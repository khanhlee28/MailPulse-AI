import hashlib
import hmac
import secrets
import json
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password, hash_token
from app.models.user import User
from app.repositories.user_repository import UserRepository
from app.repositories.audit_log_repository import AuditLogRepository
from app.core.beta import POLICY_VERSIONS
from app.schemas.auth import MessageResponse, VerificationPendingResponse
from app.services.transactional_mail_service import TransactionalMailService


def utc(value):
    return value.replace(tzinfo=timezone.utc) if value and value.tzinfo is None else value


class EmailVerificationService:
    def __init__(self, db: Session):
        self.db = db
        self.mail = TransactionalMailService()

    def _code_hash(self, user_id: int, registration_hash: str, code: str) -> str:
        return hmac.new(
            settings.JWT_SECRET_KEY.encode(),
            f"verify:{user_id}:{registration_hash}:{code}".encode(), hashlib.sha256,
        ).hexdigest()

    def register(self, request) -> VerificationPendingResponse:
        if not settings.mail_configured:
            raise HTTPException(503, "Email delivery is not configured.")
        if not request.accept_terms:
            raise HTTPException(400, "Please accept the terms and privacy policy before registering.")
        token = secrets.token_urlsafe(32)
        response = VerificationPendingResponse(registration_token=token)
        user = self.db.query(User).filter(User.email == request.email).with_for_update().first()
        # Uniform response: do not disclose existing verified/disabled accounts.
        if user and (user.is_verified or not user.is_active):
            return response
        now = datetime.now(timezone.utc)
        if user and user.verification_sent_at and now - utc(user.verification_sent_at) < timedelta(seconds=60):
            raise HTTPException(429, "Please wait before requesting another code.", headers={"Retry-After": "60"})
        password_hash = hash_password(request.password)
        if user is None:
            user = UserRepository(self.db).create_pending(
                request.email, password_hash, request.full_name, is_verified=False,
            )
        else:
            # A new registration owns a new proof and password, invalidating the
            # previous pending signup. A victim never activates an attacker's password.
            user.hashed_password = password_hash
            user.full_name = request.full_name
            user.token_version += 1
        user.verification_registration_hash = hash_token(token)
        self._send_code(user, now)
        AuditLogRepository(self.db).create(
            action="REGISTER_EMAIL_PENDING", user_id=user.id,
            details=json.dumps({"terms_accepted": True, "policy_versions": POLICY_VERSIONS}),
        )
        return response

    def _send_code(self, user, now):
        code = f"{secrets.randbelow(1_000_000):06d}"
        user.verification_code_hash = self._code_hash(user.id, user.verification_registration_hash, code)
        user.verification_expires_at = now + timedelta(minutes=10)
        user.verification_attempts = 0
        user.verification_sent_at = now
        self.mail.send(
            recipient=user.email,
            subject="MailPulse AI — Mã xác minh email",
            text=f"Mã xác minh của bạn: {code}\nMã có hiệu lực 10 phút và chỉ dùng một lần.\n"
                 "Nhập mã trong trình duyệt bạn vừa dùng để đăng ký. Không chia sẻ mã với người khác.\n"
                 "Nếu bạn không đăng ký MailPulse AI, hãy bỏ qua email này; tài khoản chưa được kích hoạt.",
            idempotency_key=f"verify-{user.id}-{user.verification_code_hash}",
        )

    def resend(self, request) -> MessageResponse:
        user = self.db.query(User).filter(User.email == request.email).with_for_update().first()
        if (
            not user or not user.is_active or user.is_verified
            or not user.verification_registration_hash
            or not hmac.compare_digest(user.verification_registration_hash, hash_token(request.registration_token))
        ):
            raise HTTPException(400, "Registration session is invalid. Please register again.")
        now = datetime.now(timezone.utc)
        if user.verification_sent_at and now - utc(user.verification_sent_at) < timedelta(seconds=60):
            raise HTTPException(429, "Please wait before requesting another code.", headers={"Retry-After": "60"})
        self._send_code(user, now)
        self.db.commit()
        return MessageResponse(message="Đã gửi lại mã xác minh. Mã trước đó không còn hiệu lực.")

    def verify(self, request) -> MessageResponse:
        user = self.db.query(User).filter(User.email == request.email).with_for_update().first()
        now = datetime.now(timezone.utc)
        invalid = HTTPException(400, "Code or registration session is invalid or expired. Please request a new code.")
        if (
            not user or not user.is_active or user.is_verified
            or not user.verification_expires_at or utc(user.verification_expires_at) <= now
            or not user.verification_registration_hash or not user.verification_code_hash
            or not hmac.compare_digest(user.verification_registration_hash, hash_token(request.registration_token))
        ):
            raise invalid
        if user.verification_attempts >= 5:
            raise HTTPException(429, "Too many incorrect codes. Please request a new code.")
        filters = (
            User.id == user.id, User.is_verified.is_(False),
            User.verification_registration_hash == user.verification_registration_hash,
            User.verification_code_hash == user.verification_code_hash,
            User.verification_attempts < 5,
            User.verification_expires_at > now,
        )
        expected = self._code_hash(user.id, user.verification_registration_hash, request.code)
        if not hmac.compare_digest(expected, user.verification_code_hash):
            self.db.query(User).filter(*filters).update(
                {User.verification_attempts: User.verification_attempts + 1}, synchronize_session=False,
            )
            self.db.commit()
            raise invalid
        count = self.db.query(User).filter(*filters).update({
            User.is_verified: True, User.verification_code_hash: None,
            User.verification_registration_hash: None, User.verification_expires_at: None,
            User.verification_attempts: 0,
        }, synchronize_session=False)
        self.db.commit()
        if count != 1:
            raise invalid
        return MessageResponse(message="Email đã được xác minh. Anh/chị có thể đăng nhập.")
