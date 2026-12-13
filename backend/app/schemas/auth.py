import re
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, field_validator, model_validator, ConfigDict

EMAIL_REGEX = r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$"

def validate_email_str(v: str) -> str:
    if not v:
        raise ValueError("Email cannot be empty")
    cleaned = v.strip().lower()
    if len(cleaned) > 254 or not re.fullmatch(EMAIL_REGEX, cleaned):
        raise ValueError("Invalid email address format")
    return cleaned


class UserProfileResponse(BaseModel):
    id: int
    email: str
    full_name: Optional[str] = None
    avatar_url: Optional[str] = None
    is_active: bool = True
    is_verified: bool = True
    ai_processing_enabled: bool = False
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class UpdateProfileRequest(BaseModel):
    full_name: Optional[str] = Field(None, max_length=255)
    avatar_url: Optional[str] = Field(None, max_length=500)


class PasswordFields(BaseModel):
    @field_validator("password", "new_password", "current_password", check_fields=False)
    @classmethod
    def bounded_password(cls, value: str) -> str:
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Password must not exceed 72 UTF-8 bytes.")
        return value


class RegisterRequest(PasswordFields):
    email: str
    password: str = Field(..., min_length=8, description="Password must be at least 8 characters long")
    confirm_password: Optional[str] = Field(None, description="Optional confirmation password")
    full_name: Optional[str] = Field(None, max_length=255)
    accept_terms: bool = False
    invite_code: Optional[str] = Field(
        None,
        min_length=32,
        max_length=128,
        pattern=r"^[A-Za-z0-9_-]+$",
        description="Email-bound invitation code required for private beta registration",
    )

    @field_validator("email")
    @classmethod
    def check_email(cls, v: str) -> str:
        return validate_email_str(v)

    @model_validator(mode="after")
    def check_password_confirmation(self):
        if self.confirm_password is not None and self.password != self.confirm_password:
            raise ValueError("Password confirmation does not match password")
        return self


class LoginRequest(PasswordFields):
    email: str
    password: str

    @field_validator("email")
    @classmethod
    def check_email(cls, v: str) -> str:
        return validate_email_str(v)


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int
    user: Optional[UserProfileResponse] = None


class RefreshTokenRequest(BaseModel):
    refresh_token: str


class ForgotPasswordRequest(BaseModel):
    email: str

    @field_validator("email")
    @classmethod
    def check_email(cls, v: str) -> str:
        return validate_email_str(v)


class ResetPasswordRequest(PasswordFields):
    token: str = Field(min_length=32, max_length=128, pattern=r"^[A-Za-z0-9_-]+$")
    new_password: str = Field(..., min_length=8, description="New password must be at least 8 characters long")
    confirm_password: Optional[str] = Field(None, description="Optional confirmation password")

    @model_validator(mode="after")
    def check_password_confirmation(self):
        if self.confirm_password is not None and self.new_password != self.confirm_password:
            raise ValueError("Password confirmation does not match new password")
        return self


class ChangePasswordRequest(PasswordFields):
    current_password: str
    new_password: str = Field(..., min_length=8, description="New password must be at least 8 characters long")
    confirm_password: Optional[str] = Field(None, description="Optional confirmation password")

    @model_validator(mode="after")
    def check_password_confirmation(self):
        if self.confirm_password is not None and self.new_password != self.confirm_password:
            raise ValueError("Password confirmation does not match new password")
        return self


class MessageResponse(BaseModel):
    message: str
    detail: Optional[str] = None


class VerificationPendingResponse(BaseModel):
    verification_required: bool = True
    registration_token: str
    expires_in: int = 600
    resend_after: int = 60
    message: str = "Nếu có thể đăng ký bằng email này, mã xác minh đã được gửi. Kiểm tra hộp thư và mục spam."


class VerificationSessionRequest(ForgotPasswordRequest):
    registration_token: str = Field(min_length=32, max_length=128, pattern=r"^[A-Za-z0-9_-]+$")


class VerifyEmailRequest(VerificationSessionRequest):
    code: str = Field(pattern=r"^[0-9]{6}$")
