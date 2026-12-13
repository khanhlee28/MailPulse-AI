import json
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.core.config import settings
from app.core.beta import ensure_beta_email_allowed
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_token,
)
from app.models.user import User
from app.repositories.user_repository import UserRepository
from app.repositories.refresh_token_repository import RefreshTokenRepository
from app.repositories.audit_log_repository import AuditLogRepository
from app.repositories.registration_invite_repository import RegistrationInviteRepository
from app.schemas.auth import (
    RegisterRequest,
    LoginRequest,
    TokenResponse,
    RefreshTokenRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    ChangePasswordRequest,
    UserProfileResponse,
    MessageResponse,
)
from app.services.registration_invite_service import require_valid_invite


def is_expired(expires_at: Optional[datetime]) -> bool:
    if not expires_at:
        return True
    if expires_at.tzinfo is None:
        return datetime.utcnow() > expires_at
    return datetime.now(timezone.utc) > expires_at


class AuthService:
    def __init__(self, db: Session):
        self.db = db
        self.user_repo = UserRepository(db)
        self.token_repo = RefreshTokenRepository(db)
        self.audit_repo = AuditLogRepository(db)
        self.invite_repo = RegistrationInviteRepository(db)

    def _generate_token_response(self, user: User) -> TokenResponse:
        access_token = create_access_token(user.id, token_version=user.token_version)
        refresh_token = create_refresh_token(user.id, token_version=user.token_version)
        
        # Save hashed refresh token to database
        refresh_token_hash = hash_token(refresh_token)
        expires_at = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
        self.token_repo.create(user.id, refresh_token_hash, expires_at)
        
        return TokenResponse(
            access_token=access_token,
            refresh_token=refresh_token,
            token_type="bearer",
            expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            user=UserProfileResponse.model_validate(user),
        )

    def register(
        self,
        req: RegisterRequest,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ):
        if settings.public_registration_enabled:
            from app.services.email_verification_service import EmailVerificationService
            try:
                return EmailVerificationService(self.db).register(req)
            except IntegrityError:
                self.db.rollback()
                raise HTTPException(409, "A registration is already in progress. Please try again shortly.") from None
        ensure_beta_email_allowed(req.email)
        invite = require_valid_invite(req.email, req.invite_code)
        if self.invite_repo.has_been_used(invite.code_hash):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="A valid invitation code is required to register for the private beta",
            )

        existing = self.user_repo.get_by_email(req.email)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email is already registered"
            )

        hashed_pwd = hash_password(req.password)
        try:
            user = self.user_repo.create_pending(
                email=req.email,
                hashed_password=hashed_pwd,
                full_name=req.full_name,
            )
            self.invite_repo.record_use(invite.code_hash)
            self.audit_repo.create(
                action="REGISTER",
                user_id=user.id,
                resource_type="user",
                resource_id=str(user.id),
                ip_address=ip_address,
                user_agent=user_agent,
                details=json.dumps({"email": user.email}),
            )
        except IntegrityError as exc:
            self.db.rollback()
            if self.user_repo.get_by_email(req.email):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Email is already registered",
                ) from exc
            if self.invite_repo.has_been_used(invite.code_hash):
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="A valid invitation code is required to register for the private beta",
                ) from exc
            raise

        return self._generate_token_response(user)

    def login(
        self,
        req: LoginRequest,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> TokenResponse:
        user = self.user_repo.get_by_email(req.email)
        
        # Constant time or secure check: do not leak whether email exists
        if not user or not verify_password(req.password, user.hashed_password):
            self.audit_repo.create(
                action="LOGIN_FAILED",
                user_id=user.id if user else None,
                resource_type="user",
                resource_id=str(user.id) if user else None,
                ip_address=ip_address,
                user_agent=user_agent,
                details=json.dumps({"email": req.email, "reason": "invalid_credentials"}),
            )
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password",
                headers={"WWW-Authenticate": "Bearer"},
            )

        ensure_beta_email_allowed(user.email)
        if not user.is_verified:
            raise HTTPException(status_code=403, detail="Please verify your email before signing in.")
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is deactivated or disabled"
            )

        # Audit log LOGIN_SUCCESS
        self.audit_repo.create(
            action="LOGIN_SUCCESS",
            user_id=user.id,
            resource_type="user",
            resource_id=str(user.id),
            ip_address=ip_address,
            user_agent=user_agent,
            details=json.dumps({"email": user.email}),
        )

        return self._generate_token_response(user)

    def refresh_token(
        self,
        req: RefreshTokenRequest,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> TokenResponse:
        payload = decode_token(req.refresh_token)
        if not payload or payload.get("type") != "refresh":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired refresh token",
                headers={"WWW-Authenticate": "Bearer"},
            )

        token_hash = hash_token(req.refresh_token)
        token_record = self.token_repo.get_by_token(token_hash)

        if not token_record or token_record.revoked:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token has been revoked or is invalid",
                headers={"WWW-Authenticate": "Bearer"},
            )

        if is_expired(token_record.expires_at):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token has expired",
                headers={"WWW-Authenticate": "Bearer"},
            )

        user = self.user_repo.get_by_id(token_record.user_id)
        if not user or not user.is_active or not user.is_verified:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User account is inactive or not found",
                headers={"WWW-Authenticate": "Bearer"},
            )

        ensure_beta_email_allowed(user.email)
        # Rotate refresh token: revoke current token
        if (
            str(user.id) != payload.get("sub")
            or type(payload.get("ver", 0)) is not int
            or payload.get("ver", 0) != user.token_version
            or not self.token_repo.consume(token_hash)
        ):
            self.db.rollback()
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token is no longer valid. Please sign in again.",
                headers={"WWW-Authenticate": "Bearer"},
            )

        # Audit log REFRESH_TOKEN
        self.audit_repo.create(
            action="REFRESH_TOKEN",
            user_id=user.id,
            resource_type="refresh_token",
            resource_id=str(token_record.id),
            ip_address=ip_address,
            user_agent=user_agent,
            details=json.dumps({"user_id": user.id}),
        )

        return self._generate_token_response(user)

    def logout(
        self,
        req: RefreshTokenRequest,
        current_user_id: Optional[int] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> MessageResponse:
        token_hash = hash_token(req.refresh_token)
        token_record = self.token_repo.get_by_token(token_hash)
        
        uid = current_user_id
        if token_record:
            self.token_repo.revoke(token_hash)
            uid = uid or token_record.user_id

        # Audit log LOGOUT
        self.audit_repo.create(
            action="LOGOUT",
            user_id=uid,
            resource_type="user",
            resource_id=str(uid) if uid else None,
            ip_address=ip_address,
            user_agent=user_agent,
            details=json.dumps({"revoked": bool(token_record)}),
        )

        return MessageResponse(message="Successfully logged out")

    def forgot_password(
        self,
        req: ForgotPasswordRequest,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> dict:
        test_mode = settings.ENVIRONMENT.strip().lower() == "development" and settings.PASSWORD_RESET_TEST_MODE
        if not test_mode and not settings.mail_configured:
            return {
                "message": "Password recovery is currently unavailable. Please contact support."
            }

        user = self.db.query(User).filter(User.email == req.email).with_for_update().first()
        reset_token = None

        now = datetime.now(timezone.utc)
        from app.services.email_verification_service import utc
        recently_sent = user and user.password_reset_sent_at and now - utc(user.password_reset_sent_at) < timedelta(seconds=60)
        if user and user.is_active and user.is_verified and not recently_sent:
            reset_token = secrets.token_urlsafe(32)
            user.reset_password_token = hash_token(reset_token)
            user.reset_password_token_expires_at = datetime.now(timezone.utc) + timedelta(minutes=30)
            user.password_reset_sent_at = now
            if not test_mode:
                from app.services.transactional_mail_service import TransactionalMailService
                link = f"{settings.FRONTEND_URL.rstrip('/')}/reset-password#token={reset_token}"
                TransactionalMailService().send(
                    recipient=user.email, subject="MailPulse AI — Đặt lại mật khẩu",
                    text=f"Để đặt lại mật khẩu, mở liên kết sau trong vòng 30 phút:\n{link}\n"
                         "Liên kết chỉ dùng một lần. Nếu bạn không yêu cầu, hãy bỏ qua email này.",
                    idempotency_key=f"reset-{user.id}-{hash_token(reset_token)}",
                )

            self.audit_repo.create(
                action="PASSWORD_RESET_REQUEST",
                user_id=user.id,
                resource_type="user",
                resource_id=str(user.id),
                ip_address=ip_address,
                user_agent=user_agent,
                details=json.dumps({"email": user.email}),
            )

        resp = {
            "message": "If the email is registered, password reset instructions have been sent."
        }
        # In development mode, provide reset_token directly to enable seamless frontend / API testing
        if settings.ENVIRONMENT.strip().lower() == "development" and settings.PASSWORD_RESET_TEST_MODE and reset_token:
            resp["reset_token"] = reset_token

        return resp

    def reset_password(
        self,
        req: ResetPasswordRequest,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> MessageResponse:
        if not settings.mail_configured and not (
            settings.ENVIRONMENT.strip().lower() == "development"
            and settings.PASSWORD_RESET_TEST_MODE
        ):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found")

        user = self.db.query(User).filter(User.reset_password_token == hash_token(req.token)).with_for_update().first()

        if not user or not user.is_active or not user.is_verified or not user.reset_password_token_expires_at:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired password reset token"
            )

        if is_expired(user.reset_password_token_expires_at):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password reset token has expired"
            )

        consumed = self.db.query(User).filter(
            User.id == user.id,
            User.reset_password_token == hash_token(req.token),
            User.reset_password_token_expires_at > datetime.now(timezone.utc),
        ).update({User.reset_password_token: None}, synchronize_session=False)
        if consumed != 1:
            self.db.rollback()
            raise HTTPException(400, "Invalid or expired password reset token")
        self._replace_password_and_revoke_sessions(user, req.new_password)

        # Audit log PASSWORD_RESET
        self.audit_repo.create(
            action="PASSWORD_RESET",
            user_id=user.id,
            resource_type="user",
            resource_id=str(user.id),
            ip_address=ip_address,
            user_agent=user_agent,
            details=json.dumps({"status": "success"}),
        )

        return MessageResponse(message="Password reset successfully. You can now login with your new password.")

    def change_password(
        self,
        user: User,
        req: ChangePasswordRequest,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> MessageResponse:
        if not verify_password(req.current_password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is incorrect"
            )

        self._replace_password_and_revoke_sessions(user, req.new_password)

        # Audit log PASSWORD_CHANGED
        self.audit_repo.create(
            action="PASSWORD_CHANGED",
            user_id=user.id,
            resource_type="user",
            resource_id=str(user.id),
            ip_address=ip_address,
            user_agent=user_agent,
            details=json.dumps({"status": "success"}),
        )

        return MessageResponse(message="Password changed. All sessions were signed out; please sign in again.")

    def _replace_password_and_revoke_sessions(self, user: User, new_password: str) -> None:
        # Commit credentials, version and revocations together with the audit event.
        self.db.query(User).filter(User.id == user.id).update(
            {
                User.hashed_password: hash_password(new_password),
                User.token_version: User.token_version + 1,
                User.reset_password_token: None,
                User.reset_password_token_expires_at: None,
            },
            synchronize_session="fetch",
        )
        self.token_repo.revoke_all_for_user(user.id, commit=False)
