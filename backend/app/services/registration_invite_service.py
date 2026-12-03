import hashlib
import hmac
import json
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import HTTPException, status
from pydantic import BaseModel, ConfigDict, Field, ValidationError, field_validator

from app.core.config import settings
from app.schemas.auth import validate_email_str


class ConfiguredInvite(BaseModel):
    email: str
    code_hash: str = Field(pattern=r"^[a-f0-9]{64}$")
    expires_at: datetime

    model_config = ConfigDict(extra="forbid")

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return validate_email_str(value)

    @field_validator("expires_at")
    @classmethod
    def require_timezone(cls, value: datetime) -> datetime:
        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError("expires_at must include a timezone")
        return value.astimezone(timezone.utc)


def _configured_invites() -> List[ConfiguredInvite]:
    try:
        raw_invites = json.loads(settings.REGISTRATION_INVITES_JSON)
        if not isinstance(raw_invites, list):
            raise ValueError("expected a JSON array")
        invites = [ConfiguredInvite.model_validate(item) for item in raw_invites]
    except (json.JSONDecodeError, TypeError, ValueError, ValidationError) as exc:
        raise RuntimeError(
            "REGISTRATION_INVITES_JSON must be a JSON array of valid email-bound invitations"
        ) from exc

    emails = [invite.email for invite in invites]
    hashes = [invite.code_hash for invite in invites]
    if len(set(emails)) != len(emails) or len(set(hashes)) != len(hashes):
        raise RuntimeError("REGISTRATION_INVITES_JSON must not contain duplicate emails or codes")
    return invites


def require_valid_invite(email: str, invite_code: Optional[str]) -> ConfiguredInvite:
    if not invite_code:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="A valid invitation code is required to register for the private beta",
        )

    candidate_hash = hashlib.sha256(invite_code.encode("utf-8")).hexdigest()
    normalized_email = email.strip().lower().encode("utf-8")
    now = datetime.now(timezone.utc)
    valid_invite = None

    for invite in _configured_invites():
        email_matches = hmac.compare_digest(invite.email.encode("utf-8"), normalized_email)
        code_matches = hmac.compare_digest(invite.code_hash, candidate_hash)
        if email_matches and code_matches and invite.expires_at > now:
            valid_invite = invite

    if not valid_invite:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="A valid invitation code is required to register for the private beta",
        )
    return valid_invite
