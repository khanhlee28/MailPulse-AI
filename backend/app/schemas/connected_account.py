from datetime import datetime
import re
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator

class ConnectedAccountResponse(BaseModel):
    id: int
    user_id: int
    provider: str
    email_address: str
    account_name: Optional[str] = None
    provider_account_id: Optional[str] = None
    token_expires_at: Optional[datetime] = None
    scopes: Optional[str] = None
    is_default: bool
    sync_enabled: bool
    connection_status: str
    is_active: bool
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class UpdateSyncRequest(BaseModel):
    sync_enabled: bool


class GoogleAuthUrlResponse(BaseModel):
    authorization_url: str
    state: str


class OAuthFlowStartRequest(BaseModel):
    browser_nonce: str = Field(..., min_length=43, max_length=128, pattern=r"^[A-Za-z0-9_-]+$")
    code_challenge: str = Field(..., min_length=43, max_length=43, pattern=r"^[A-Za-z0-9_-]+$")


class OAuthFlowCompleteRequest(BaseModel):
    state: str = Field(..., min_length=43, max_length=128, pattern=r"^[A-Za-z0-9_-]+$")
    browser_nonce: str = Field(..., min_length=43, max_length=128, pattern=r"^[A-Za-z0-9_-]+$")
    code_verifier: str = Field(..., min_length=43, max_length=128, pattern=r"^[A-Za-z0-9._~-]+$")
    invite_code: Optional[str] = None
    accept_terms: bool = False

    @field_validator("invite_code")
    @classmethod
    def normalize_invalid_invite(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        if len(value) < 32 or len(value) > 128 or not re.fullmatch(r"[A-Za-z0-9_-]+", value):
            return ""
        return value
