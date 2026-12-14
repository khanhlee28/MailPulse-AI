import base64
import hashlib
import hmac
import json
import secrets
from datetime import datetime, timedelta, timezone
from typing import Dict, Optional, Tuple

import httpx
from fastapi import HTTPException, status
from google.auth.exceptions import GoogleAuthError
from sqlalchemy import update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import decrypt_token, encrypt_token, hash_password, hash_token
from app.core.beta import ensure_beta_email_allowed, POLICY_VERSIONS
from app.models.connected_account import ConnectedAccount
from app.models.security import AuditLog, GoogleIdentity, OAuthTransaction, RegistrationInviteUse
from app.models.user import User
from app.repositories.registration_invite_repository import RegistrationInviteRepository
from app.repositories.user_repository import UserRepository
from app.schemas.auth import TokenResponse
from app.schemas.connected_account import OAuthFlowCompleteRequest
from app.services.auth_service import AuthService
from app.services.connected_account_service import ConnectedAccountService
from app.services.registration_invite_service import require_valid_invite
from app.core.config import settings
from app.services.google_oauth_service import (
    GOOGLE_CONNECT_SCOPES,
    GoogleOAuthService,
)

OAUTH_STATE_LIFETIME = timedelta(minutes=10)


def _pkce_challenge(verifier: str) -> str:
    digest = hashlib.sha256(verifier.encode("ascii")).digest()
    return base64.urlsafe_b64encode(digest).rstrip(b"=").decode("ascii")


class OAuthFlowService:
    def __init__(self, db: Session):
        self.db = db
        self.google = GoogleOAuthService()

    def begin(
        self,
        flow_type: str,
        browser_nonce: str,
        code_challenge: str,
        user_id: Optional[int] = None,
        connected_account_id: Optional[int] = None,
    ) -> Dict[str, str]:
        if flow_type not in {"login", "connect", "reconnect"}:
            raise ValueError("Unsupported OAuth flow")
        if flow_type == "login" and user_id is not None:
            raise ValueError("Login flow cannot be bound to an authenticated user")
        if flow_type != "login" and user_id is None:
            raise ValueError("Account connection requires an authenticated user")

        now = datetime.now(timezone.utc)
        self.db.query(OAuthTransaction).filter(OAuthTransaction.expires_at <= now).delete(
            synchronize_session=False
        )
        state = secrets.token_urlsafe(32)
        oidc_nonce = secrets.token_urlsafe(32)
        transaction = OAuthTransaction(
            state_hash=hash_token(state),
            flow_type=flow_type,
            user_id=user_id,
            connected_account_id=connected_account_id,
            browser_nonce_hash=hash_token(browser_nonce),
            oidc_nonce_hash=hash_token(oidc_nonce),
            code_challenge=code_challenge,
            status="pending",
            expires_at=now + OAUTH_STATE_LIFETIME,
        )
        self.db.add(transaction)
        self.db.commit()

        authorization_url = self.google.get_authorization_url(
            state=state,
            oidc_nonce=oidc_nonce,
            code_challenge=code_challenge,
            is_connect=flow_type != "login",
        )
        return {"authorization_url": authorization_url, "state": state}

    def receive_callback(
        self,
        state: Optional[str],
        code: Optional[str],
        error: Optional[str],
    ) -> Optional[str]:
        if not state:
            return None

        now = datetime.now(timezone.utc)
        state_hash = hash_token(state)
        claimed = self.db.query(OAuthTransaction).filter(
            OAuthTransaction.state_hash == state_hash,
            OAuthTransaction.status == "pending",
            OAuthTransaction.expires_at > now,
        ).update({"status": "processing"}, synchronize_session=False)
        if claimed != 1:
            self.db.rollback()
            return None

        transaction = (
            self.db.query(OAuthTransaction)
            .filter(OAuthTransaction.state_hash == state_hash)
            .first()
        )
        if (
            transaction.flow_type in {"connect", "reconnect"}
            and transaction.user_id is not None
        ):
            owner = self.db.query(User).filter(User.id == transaction.user_id).first()
            if not owner:
                transaction.status = "failed"
                self.db.commit()
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Private Beta account is no longer available.",
                )
            try:
                ensure_beta_email_allowed(owner.email)
            except HTTPException:
                transaction.status = "failed"
                self.db.commit()
                raise
        if error or not code:
            transaction.status = "failed"
            self.db.commit()
            return transaction.flow_type

        transaction.encrypted_authorization_code = encrypt_token(code)
        transaction.status = "callback_received"
        transaction.callback_received_at = now
        self.db.commit()
        return transaction.flow_type

    def complete_login(self, request: OAuthFlowCompleteRequest) -> TokenResponse:
        transaction, authorization_code = self._claim_transaction(request, "login", None)
        try:
            token_data = self.google.exchange_code(authorization_code, request.code_verifier)
            claims = self._verify_claims(transaction, token_data)
            user = self._resolve_login_user(claims, request.invite_code, accept_terms=request.accept_terms)
        except (ValueError, httpx.HTTPError, GoogleAuthError) as exc:
            self._mark_failed(transaction)
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Google sign-in could not be completed. Please start again.",
            ) from exc
        except HTTPException:
            self._mark_failed(transaction)
            raise

        self._mark_completed(transaction)
        return AuthService(self.db)._generate_token_response(user)

    def complete_connection(
        self,
        request: OAuthFlowCompleteRequest,
        user_id: int,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> ConnectedAccount:
        transaction, authorization_code = self._claim_transaction(
            request, {"connect", "reconnect"}, user_id
        )
        try:
            token_data = self.google.exchange_code(authorization_code, request.code_verifier)
            claims = self._verify_claims(transaction, token_data)
            access_token = token_data.get("access_token")
            if not isinstance(access_token, str) or not access_token:
                raise ValueError("Google did not issue an access token")

            granted_scopes = set(str(token_data.get("scope", "")).split())
            required_scopes = {
                "https://www.googleapis.com/auth/gmail.readonly",
                "https://www.googleapis.com/auth/gmail.compose",
            }
            if not required_scopes.issubset(granted_scopes):
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Gmail read and compose permissions are required.",
                )

            account = ConnectedAccountService(self.db).connect_google_identity(
                user_id=user_id,
                provider_subject=claims["sub"],
                email=claims["email"],
                account_name=claims.get("name"),
                access_token=access_token,
                refresh_token=token_data.get("refresh_token"),
                expires_in=token_data.get("expires_in", 3600),
                scopes=token_data.get("scope", " ".join(GOOGLE_CONNECT_SCOPES)),
                expected_account_id=transaction.connected_account_id,
                ip_address=ip_address,
                user_agent=user_agent,
            )
        except (ValueError, httpx.HTTPError, GoogleAuthError) as exc:
            self._mark_failed(transaction)
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Google account connection could not be completed. Please start again.",
            ) from exc
        except HTTPException:
            self._mark_failed(transaction)
            raise

        self._mark_completed(transaction)
        return account

    def _claim_transaction(
        self,
        request: OAuthFlowCompleteRequest,
        expected_flows,
        user_id: Optional[int],
    ) -> Tuple[OAuthTransaction, str]:
        if isinstance(expected_flows, str):
            expected_flows = {expected_flows}

        transaction = (
            self.db.query(OAuthTransaction)
            .filter(OAuthTransaction.state_hash == hash_token(request.state))
            .with_for_update()
            .first()
        )
        now = datetime.now(timezone.utc)
        if not transaction or transaction.flow_type not in expected_flows:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid OAuth flow.")
        if transaction.status != "callback_received" or _is_expired(transaction.expires_at, now):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="OAuth flow is expired or already used.")
        if transaction.user_id != user_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="OAuth flow belongs to another user.")
        if not hmac.compare_digest(transaction.browser_nonce_hash, hash_token(request.browser_nonce)):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="OAuth browser session does not match.")
        if not hmac.compare_digest(transaction.code_challenge, _pkce_challenge(request.code_verifier)):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="OAuth browser proof is invalid.")

        claimed = self.db.execute(
            update(OAuthTransaction)
            .where(
                OAuthTransaction.id == transaction.id,
                OAuthTransaction.status == "callback_received",
                OAuthTransaction.expires_at > now,
            )
            .values(status="processing")
            .execution_options(synchronize_session=False)
        ).rowcount
        if claimed != 1:
            self.db.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="OAuth flow is expired or already used.",
            )

        authorization_code = decrypt_token(transaction.encrypted_authorization_code or "")
        if not authorization_code:
            transaction.status = "failed"
            transaction.encrypted_authorization_code = None
            self.db.commit()
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="OAuth authorization code is unavailable.")
        transaction.status = "processing"
        self.db.commit()
        return transaction, authorization_code

    def _verify_claims(self, transaction: OAuthTransaction, token_data: dict) -> dict:
        encoded_id_token = token_data.get("id_token")
        if not isinstance(encoded_id_token, str) or not encoded_id_token:
            raise ValueError("Google did not return an ID token")
        claims = self.google.verify_id_token(encoded_id_token, transaction.oidc_nonce_hash)
        claims["email"] = claims["email"].strip().lower()
        return claims

    def _resolve_login_user(self, claims: dict, invite_code: Optional[str] = None, *, accept_terms: bool = False) -> User:
        subject = claims["sub"]
        email = claims["email"]
        ensure_beta_email_allowed(email)
        identity = (
            self.db.query(GoogleIdentity)
            .filter(GoogleIdentity.provider_subject == subject)
            .first()
        )
        account = (
            self.db.query(ConnectedAccount)
            .filter(
                ConnectedAccount.provider == "google",
                ConnectedAccount.provider_account_id == subject,
            )
            .first()
        )
        accounts_for_email = (
            self.db.query(ConnectedAccount)
            .filter(
                ConnectedAccount.provider == "google",
                ConnectedAccount.email_address == email,
            )
            .all()
        )
        email_owners = {account.user_id for account in accounts_for_email}
        if len(email_owners) > 1:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Google account ownership requires administrator review.",
            )

        if identity:
            if (
                (account and account.user_id != identity.user_id)
                or any(item.user_id != identity.user_id for item in accounts_for_email)
            ):
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Google identity ownership requires administrator review.",
                )
            user = self.db.query(User).filter(User.id == identity.user_id).first()
            if not user or not user.is_active:
                raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="User account is inactive.")
            identity.email = email
            self.db.commit()
            return user

        email_user = self.db.query(User).filter(User.email == email).first()
        email_owner_id = next(iter(email_owners)) if email_owners else None
        if account and email_owner_id and account.user_id != email_owner_id:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Google account ownership requires administrator review.",
            )
        if email_owner_id and email_user and email_owner_id != email_user.id:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Google account ownership requires administrator review.",
            )

        if not account and email_owner_id is not None:
            raise HTTPException(409, "Google account ownership requires review; email-only linking is disabled.")
        user_id = account.user_id if account else None
        user = self.db.query(User).filter(User.id == user_id).first() if user_id else None
        if not user:
            if email_user:
                # A matching email alone does not prove control of the existing
                # MailPulse account, even when Google's email is verified.
                raise HTTPException(409, "This email already has a MailPulse account. Sign in using its existing method; automatic linking is disabled.")
        invite = None
        needs_new_user = user is None
        if needs_new_user and settings.public_registration_enabled and not accept_terms:
            raise HTTPException(400, "Please accept the terms and privacy policy before creating an account.")
        if needs_new_user and not settings.public_registration_enabled:
            try:
                invite = require_valid_invite(email, invite_code)
                invite_repo = RegistrationInviteRepository(self.db)
                if invite_repo.has_been_used(invite.code_hash):
                    raise ValueError("invite has already been consumed")
            except (HTTPException, ValueError) as exc:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Google sign-in could not be completed. Please start again.",
                ) from exc

        if user and not user.is_active:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="User account is inactive.")

        try:
            if needs_new_user:
                user = UserRepository(self.db).create_pending(
                    email=email,
                    hashed_password=hash_password(secrets.token_urlsafe(48)),
                    full_name=claims.get("name") or email.split("@", 1)[0],
                )
                if invite:
                    self.db.add(RegistrationInviteUse(code_hash=invite.code_hash))
                if settings.public_registration_enabled:
                    self.db.add(AuditLog(
                        user_id=user.id,
                        action="REGISTER_GOOGLE",
                        resource_type="user",
                        resource_id=str(user.id),
                        details=json.dumps({
                            "terms_accepted": True,
                            "policy_versions": {
                                key: POLICY_VERSIONS[key] for key in ("terms", "privacy")
                            },
                        }),
                    ))

            identity = GoogleIdentity(user_id=user.id, provider_subject=subject, email=email)
            self.db.add(identity)
            self.db.commit()
        except IntegrityError:
            self.db.rollback()
            identity = (
                self.db.query(GoogleIdentity)
                .filter(GoogleIdentity.provider_subject == subject)
                .first()
            )
            if not identity:
                invite_repo = RegistrationInviteRepository(self.db)
                if invite and invite_repo.has_been_used(invite.code_hash):
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail="Google sign-in could not be completed. Please start again.",
                    )
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Google identity could not be linked safely.",
                )
            linked_account = (
                self.db.query(ConnectedAccount)
                .filter(
                    ConnectedAccount.provider == "google",
                    ConnectedAccount.provider_account_id == subject,
                )
                .first()
            )
            if linked_account and linked_account.user_id != identity.user_id:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Google identity ownership requires administrator review.",
                )
            user = self.db.query(User).filter(User.id == identity.user_id).first()

        if not user or not user.is_active:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="User account is inactive.")
        return user

    def _mark_failed(self, transaction: OAuthTransaction) -> None:
        transaction.status = "failed"
        transaction.encrypted_authorization_code = None
        self.db.commit()

    def _mark_completed(self, transaction: OAuthTransaction) -> None:
        transaction.status = "completed"
        transaction.encrypted_authorization_code = None
        transaction.completed_at = datetime.now(timezone.utc)
        self.db.commit()


def _is_expired(expires_at: datetime, now: datetime) -> bool:
    if expires_at.tzinfo is None:
        return expires_at <= now.replace(tzinfo=None)
    return expires_at <= now
