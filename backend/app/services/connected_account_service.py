import json
from datetime import datetime, timedelta, timezone
from typing import List, Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import encrypt_token, decrypt_token
from app.models.connected_account import ConnectedAccount
from app.repositories.connected_account_repository import ConnectedAccountRepository
from app.repositories.audit_log_repository import AuditLogRepository
from app.schemas.connected_account import ConnectedAccountResponse
from app.services.google_oauth_service import GoogleOAuthService

class ConnectedAccountService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = ConnectedAccountRepository(db)
        self.audit_repo = AuditLogRepository(db)
        self.google_oauth = GoogleOAuthService()

    def handle_google_callback(
        self,
        code: str,
        state: str,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
        override_user_id: Optional[int] = None,
    ) -> ConnectedAccount:
        # 1. Validate state and extract user_id
        user_id = override_user_id if override_user_id is not None else self.google_oauth.validate_state(state)
        if not user_id:
            self.audit_repo.create(
                action="GOOGLE_OAUTH_FAILED",
                user_id=None,
                resource_type="google_oauth",
                ip_address=ip_address,
                user_agent=user_agent,
                details=json.dumps({"reason": "invalid_or_expired_state"}),
            )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired OAuth state parameter"
            )

        # 2. Exchange code for tokens
        try:
            token_data = self.google_oauth.exchange_code(code)
        except Exception as e:
            self.audit_repo.create(
                action="GOOGLE_OAUTH_FAILED",
                user_id=user_id,
                resource_type="google_oauth",
                ip_address=ip_address,
                user_agent=user_agent,
                details=json.dumps({"reason": "token_exchange_failed"}),
            )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Google token exchange failed: {str(e)}"
            )

        raw_access_token = token_data.get("access_token")
        raw_refresh_token = token_data.get("refresh_token")
        expires_in = token_data.get("expires_in", 3600)
        scopes = token_data.get("scope", "")

        if not raw_access_token:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No access token received from Google"
            )

        # 3. Fetch Google User Profile
        try:
            user_info = self.google_oauth.get_user_info(raw_access_token)
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Failed to fetch Google profile: {str(e)}"
            )

        google_email = user_info.get("email", "").strip().lower()
        google_name = user_info.get("name")
        google_sub = str(user_info.get("id") or user_info.get("sub") or "")

        if not google_email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Google account did not return a verified email"
            )

        # 4. Token encryption via Fernet
        encrypted_access = encrypt_token(raw_access_token)
        encrypted_refresh = encrypt_token(raw_refresh_token) if raw_refresh_token else None
        token_expires_at = datetime.now(timezone.utc) + timedelta(seconds=expires_in)

        # 5. Check duplicate or existing accounts
        existing_for_user = self.repo.get_by_user_and_email(user_id, google_email)
        if existing_for_user:
            # Reconnection / update tokens
            update_data = {
                "account_name": google_name or existing_for_user.account_name,
                "provider_account_id": google_sub or existing_for_user.provider_account_id,
                "encrypted_access_token": encrypted_access,
                "token_expires_at": token_expires_at,
                "scopes": scopes or existing_for_user.scopes,
                "connection_status": "connected",
                "is_active": True,
            }
            if encrypted_refresh:
                update_data["encrypted_refresh_token"] = encrypted_refresh

            account = self.repo.update(existing_for_user, update_data)
            self.audit_repo.create(
                action="GOOGLE_ACCOUNT_RECONNECTED",
                user_id=user_id,
                resource_type="connected_account",
                resource_id=str(account.id),
                ip_address=ip_address,
                user_agent=user_agent,
                details=json.dumps({"email": google_email}),
            )
            return account

        # Check if connected to another user
        existing_other = self.repo.get_by_email(google_email)
        if existing_other and existing_other.user_id != user_id:
            # The user has successfully authenticated via Google OAuth, proving ownership.
            # Reassign the connected account to the currently active user session.
            update_data = {
                "user_id": user_id,
                "account_name": google_name or existing_other.account_name,
                "provider_account_id": google_sub or existing_other.provider_account_id,
                "encrypted_access_token": encrypted_access,
                "token_expires_at": token_expires_at,
                "scopes": scopes or existing_other.scopes,
                "connection_status": "connected",
                "is_active": True,
            }
            if encrypted_refresh:
                update_data["encrypted_refresh_token"] = encrypted_refresh

            account = self.repo.update(existing_other, update_data)
            self.audit_repo.create(
                action="GOOGLE_ACCOUNT_REASSIGNED",
                user_id=user_id,
                resource_type="connected_account",
                resource_id=str(account.id),
                ip_address=ip_address,
                user_agent=user_agent,
                details=json.dumps({"email": google_email, "reassigned_to_user_id": user_id}),
            )
            return account

        # Determine if this is the user's first account
        user_account_count = self.repo.count_by_user(user_id)
        is_default = (user_account_count == 0)

        account = self.repo.create(
            user_id=user_id,
            provider="google",
            email_address=google_email,
            account_name=google_name,
            provider_account_id=google_sub,
            encrypted_access_token=encrypted_access,
            encrypted_refresh_token=encrypted_refresh,
            token_expires_at=token_expires_at,
            scopes=scopes,
            is_default=is_default,
            sync_enabled=True,
            connection_status="connected",
        )

        self.audit_repo.create(
            action="GOOGLE_ACCOUNT_CONNECTED",
            user_id=user_id,
            resource_type="connected_account",
            resource_id=str(account.id),
            ip_address=ip_address,
            user_agent=user_agent,
            details=json.dumps({"email": google_email, "is_default": is_default}),
        )

        return account

    def get_user_accounts(self, user_id: int) -> List[ConnectedAccountResponse]:
        accounts = self.repo.get_by_user(user_id)
        return [ConnectedAccountResponse.model_validate(acc) for acc in accounts]

    def get_account_detail(self, user_id: int, account_id: int) -> ConnectedAccountResponse:
        account = self.repo.get_by_id_and_user(account_id, user_id)
        if not account:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Connected account not found or access denied"
            )
        return ConnectedAccountResponse.model_validate(account)

    def set_default_account(
        self,
        user_id: int,
        account_id: int,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> ConnectedAccountResponse:
        account = self.repo.get_by_id_and_user(account_id, user_id)
        if not account:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Connected account not found or access denied"
            )

        updated = self.repo.set_default(user_id, account_id)
        self.audit_repo.create(
            action="GOOGLE_ACCOUNT_SET_DEFAULT",
            user_id=user_id,
            resource_type="connected_account",
            resource_id=str(account_id),
            ip_address=ip_address,
            user_agent=user_agent,
            details=json.dumps({"email": account.email_address}),
        )
        return ConnectedAccountResponse.model_validate(updated)

    def update_sync_enabled(
        self,
        user_id: int,
        account_id: int,
        sync_enabled: bool,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> ConnectedAccountResponse:
        account = self.repo.get_by_id_and_user(account_id, user_id)
        if not account:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Connected account not found or access denied"
            )

        updated = self.repo.update(account, {"sync_enabled": sync_enabled})
        action = "GOOGLE_ACCOUNT_SYNC_ENABLED" if sync_enabled else "GOOGLE_ACCOUNT_SYNC_DISABLED"
        self.audit_repo.create(
            action=action,
            user_id=user_id,
            resource_type="connected_account",
            resource_id=str(account_id),
            ip_address=ip_address,
            user_agent=user_agent,
            details=json.dumps({"sync_enabled": sync_enabled, "email": account.email_address}),
        )
        return ConnectedAccountResponse.model_validate(updated)

    def disconnect_account(
        self,
        user_id: int,
        account_id: int,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
        purge: bool = False,
    ) -> dict:
        account = self.repo.get_by_id_and_user(account_id, user_id)
        if not account:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Connected account not found or access denied"
            )

        # Attempt token revocation at Google
        try:
            if account.encrypted_refresh_token:
                raw_refresh = decrypt_token(account.encrypted_refresh_token)
                self.google_oauth.revoke_token(raw_refresh)
            elif account.encrypted_access_token:
                raw_access = decrypt_token(account.encrypted_access_token)
                self.google_oauth.revoke_token(raw_access)
        except Exception:
            pass  # Do not block disconnect if Google revocation endpoint is unreachable

        email = account.email_address

        if purge:
            # Xóa hẳn: tài khoản liên kết và toàn bộ thư, tóm tắt, việc, hạn chót, bản nháp
            # của tài khoản này (cascade). Nhật ký chỉ ghi id, không ghi địa chỉ email.
            self.audit_repo.create(
                action="GOOGLE_ACCOUNT_PURGED",
                user_id=user_id,
                resource_type="connected_account",
                resource_id=str(account_id),
                ip_address=ip_address,
                user_agent=user_agent,
                details=json.dumps({"purged": True}),
            )
            self.repo.delete(account)
            return {"message": f"Disconnected {email} and deleted all of its stored data", "purged": True}

        self.repo.disconnect(account)

        self.audit_repo.create(
            action="GOOGLE_ACCOUNT_DISCONNECTED",
            user_id=user_id,
            resource_type="connected_account",
            resource_id=str(account_id),
            ip_address=ip_address,
            user_agent=user_agent,
            details=json.dumps({"email": email}),
        )

        return {"message": f"Successfully disconnected account {email}", "purged": False}
