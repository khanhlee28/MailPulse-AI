import json
from datetime import datetime, timedelta, timezone
from typing import List, Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import encrypt_token, decrypt_token
from app.models.connected_account import ConnectedAccount
from app.models.security import GoogleIdentity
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

    def connect_google_identity(
        self,
        user_id: int,
        provider_subject: str,
        email: str,
        account_name: Optional[str],
        access_token: str,
        refresh_token: Optional[str],
        expires_in: int,
        scopes: str,
        expected_account_id: Optional[int] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> ConnectedAccount:
        google_email = email.strip().lower()
        identity = (
            self.db.query(GoogleIdentity)
            .filter(GoogleIdentity.provider_subject == provider_subject)
            .first()
        )
        if identity and identity.user_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This Google identity is already linked to another user.",
            )

        existing_by_subject = self.repo.get_by_provider_identity("google", provider_subject)
        if existing_by_subject and existing_by_subject.user_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This Gmail account is already linked to another user.",
            )

        existing_by_email_other_user = next(
            (
                account
                for account in self.repo.get_all_by_email(google_email)
                if account.user_id != user_id
            ),
            None,
        )
        if existing_by_email_other_user:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This Gmail address is already associated with another user's account.",
            )

        expected_account = None
        if expected_account_id is not None:
            expected_account = self.repo.get_by_id_and_user(expected_account_id, user_id)
            if not expected_account:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Connected account not found or access denied",
                )
            if expected_account.provider_account_id and expected_account.provider_account_id != provider_subject:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="The reconnected Google identity does not match this account.",
                )

        existing_for_email = self.repo.get_by_user_and_email(user_id, google_email)
        if existing_by_subject and expected_account and existing_by_subject.id != expected_account.id:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This Google identity is already linked to another account.",
            )
        if existing_for_email and existing_for_email.provider_account_id not in (None, provider_subject):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This email is already associated with a different Google identity.",
            )

        existing = existing_by_subject or expected_account or existing_for_email
        if existing and existing.provider_account_id not in (None, provider_subject):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This account is associated with a different Google identity.",
            )

        try:
            ttl_seconds = max(0, int(expires_in))
        except (TypeError, ValueError):
            ttl_seconds = 3600
        encrypted_access = encrypt_token(access_token)
        encrypted_refresh = encrypt_token(refresh_token) if refresh_token else None
        token_expires_at = datetime.now(timezone.utc) + timedelta(seconds=ttl_seconds)
        update_data = {
            "provider_account_id": provider_subject,
            "email_address": google_email,
            "account_name": account_name or (existing.account_name if existing else None),
            "encrypted_access_token": encrypted_access,
            "token_expires_at": token_expires_at,
            "scopes": scopes or (existing.scopes if existing else None),
            "connection_status": "connected",
            "is_active": True,
            "sync_enabled": True,
        }
        if encrypted_refresh:
            update_data["encrypted_refresh_token"] = encrypted_refresh

        if existing:
            account = self.repo.update(existing, update_data)
            action = "GOOGLE_ACCOUNT_RECONNECTED"
        else:
            account = self.repo.create(
                user_id=user_id,
                provider="google",
                email_address=google_email,
                account_name=account_name,
                provider_account_id=provider_subject,
                encrypted_access_token=encrypted_access,
                encrypted_refresh_token=encrypted_refresh,
                token_expires_at=token_expires_at,
                scopes=scopes,
                is_default=False,
                sync_enabled=True,
                connection_status="connected",
            )
            action = "GOOGLE_ACCOUNT_CONNECTED"
            has_default = (
                self.db.query(ConnectedAccount)
                .filter(ConnectedAccount.user_id == user_id, ConnectedAccount.is_default.is_(True))
                .first()
            )
            if not has_default:
                account = self.repo.set_default(user_id, account.id) or account

        self.audit_repo.create(
            action=action,
            user_id=user_id,
            resource_type="connected_account",
            resource_id=str(account.id),
            ip_address=ip_address,
            user_agent=user_agent,
            details=json.dumps({"provider": "google"}),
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
            details=json.dumps({"provider": "google"}),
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
            details=json.dumps({"sync_enabled": sync_enabled}),
        )
        return ConnectedAccountResponse.model_validate(updated)

    def disconnect_account(
        self,
        user_id: int,
        account_id: int,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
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

        # Soft disconnect or delete
        email = account.email_address
        self.repo.disconnect(account)

        self.audit_repo.create(
            action="GOOGLE_ACCOUNT_DISCONNECTED",
            user_id=user_id,
            resource_type="connected_account",
            resource_id=str(account_id),
            ip_address=ip_address,
            user_agent=user_agent,
            details=json.dumps({"provider": "google"}),
        )

        return {"message": f"Successfully disconnected account {email}"}
