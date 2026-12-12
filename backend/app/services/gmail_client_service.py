from datetime import datetime, timedelta, timezone
from typing import Dict, Any, List, Optional
import time
import httpx
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import encrypt_token, decrypt_token
from app.models.connected_account import ConnectedAccount

GMAIL_API_BASE = "https://gmail.googleapis.com/gmail/v1/users/me"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"

class GmailClientService:
    def __init__(self, db: Session):
        self.db = db

    def get_valid_access_token(self, account: ConnectedAccount) -> str:
        """Ensure Google access token is valid, refreshing if expired."""
        now = datetime.now(timezone.utc)
        expires_at = account.token_expires_at
        
        # Check if expired or within 5 minutes of expiration
        is_expired = False
        if not expires_at:
            is_expired = True
        elif expires_at.tzinfo is None:
            is_expired = datetime.utcnow() >= (expires_at - timedelta(minutes=5))
        else:
            is_expired = now >= (expires_at - timedelta(minutes=5))

        if not is_expired and account.encrypted_access_token:
            return decrypt_token(account.encrypted_access_token)

        # Token is expired, use refresh token
        if not account.encrypted_refresh_token:
            account.connection_status = "expired"
            self.db.commit()
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Google account {account.email_address} has expired and lacks a refresh token. Reconnection required."
            )

        raw_refresh_token = decrypt_token(account.encrypted_refresh_token)
        if not raw_refresh_token:
            account.connection_status = "expired"
            self.db.commit()
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Could not decrypt refresh token for {account.email_address}."
            )

        # Request new access token from Google
        data = {
            "client_id": settings.GOOGLE_CLIENT_ID,
            "client_secret": settings.GOOGLE_CLIENT_SECRET,
            "refresh_token": raw_refresh_token,
            "grant_type": "refresh_token",
        }

        try:
            with httpx.Client(timeout=15.0) as client:
                resp = client.post(GOOGLE_TOKEN_URL, data=data)
                if resp.status_code != 200:
                    account.connection_status = "expired"
                    self.db.commit()
                    raise HTTPException(
                        status_code=status.HTTP_401_UNAUTHORIZED,
                        detail=f"Google token refresh failed: {resp.text}"
                    )
                token_data = resp.json()
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Google OAuth service unreachable: {str(e)}"
            )

        new_access_token = token_data.get("access_token")
        expires_in = token_data.get("expires_in", 3600)

        if not new_access_token:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Google did not return an access token upon refresh."
            )

        # Encrypt and save updated token
        account.encrypted_access_token = encrypt_token(new_access_token)
        account.token_expires_at = datetime.now(timezone.utc) + timedelta(seconds=expires_in)
        account.connection_status = "connected"
        account.is_active = True
        self.db.commit()

        return new_access_token

    def _api_get(self, account: ConnectedAccount, endpoint: str, params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        url = f"{GMAIL_API_BASE}/{endpoint.lstrip('/')}"
        retry_count = 0
        auth_refresh_attempted = False

        with httpx.Client(timeout=25.0) as client:
            while True:
                access_token = self.get_valid_access_token(account)
                headers = {"Authorization": f"Bearer {access_token}"}
                try:
                    resp = client.get(url, headers=headers, params=params)
                except httpx.RequestError as exc:
                    if retry_count >= 2:
                        raise HTTPException(
                            status_code=status.HTTP_502_BAD_GATEWAY,
                            detail="Gmail API request failed after retries.",
                        ) from exc
                    time.sleep(2 ** retry_count)
                    retry_count += 1
                    continue

                if resp.status_code == 401 and not auth_refresh_attempted:
                    account.token_expires_at = datetime.now(timezone.utc) - timedelta(hours=1)
                    self.db.commit()
                    auth_refresh_attempted = True
                    continue

                if resp.status_code == 404 and "history" in endpoint:
                    raise ValueError("HISTORY_EXPIRED")

                if resp.status_code in {408, 429, 500, 502, 503, 504} and retry_count < 2:
                    retry_after = resp.headers.get("Retry-After")
                    try:
                        delay = min(max(float(retry_after), 0), 5) if retry_after else 2 ** retry_count
                    except ValueError:
                        delay = 2 ** retry_count
                    time.sleep(delay)
                    retry_count += 1
                    continue

                if resp.status_code != 200:
                    raise HTTPException(
                        status_code=resp.status_code,
                        detail=f"Gmail API error ({resp.status_code}): {resp.text}"
                    )
                return resp.json()

    def get_profile(self, account: ConnectedAccount) -> Dict[str, Any]:
        return self._api_get(account, "profile")

    def list_labels(self, account: ConnectedAccount) -> List[Dict[str, Any]]:
        data = self._api_get(account, "labels")
        return data.get("labels", [])

    def list_messages(
        self,
        account: ConnectedAccount,
        max_results: int = 50,
        page_token: Optional[str] = None,
        query: Optional[str] = None,
        include_spam_trash: bool = False,
    ) -> Dict[str, Any]:
        params = {"maxResults": max_results}
        if page_token:
            params["pageToken"] = page_token
        if query:
            params["q"] = query
        if include_spam_trash:
            params["includeSpamTrash"] = "true"
        return self._api_get(account, "messages", params=params)

    def get_message(self, account: ConnectedAccount, message_id: str, format: str = "full") -> Dict[str, Any]:
        return self._api_get(account, f"messages/{message_id}", params={"format": format})

    def get_thread(self, account: ConnectedAccount, thread_id: str) -> Dict[str, Any]:
        return self._api_get(account, f"threads/{thread_id}")

    def list_history(
        self,
        account: ConnectedAccount,
        start_history_id: str,
        max_results: int = 100,
        page_token: Optional[str] = None
    ) -> Dict[str, Any]:
        params = {
            "startHistoryId": start_history_id,
            "maxResults": max_results
        }
        if page_token:
            params["pageToken"] = page_token
        return self._api_get(account, "history", params=params)
