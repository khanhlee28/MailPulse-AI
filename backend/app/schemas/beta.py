from datetime import datetime
from typing import Any, Dict, Literal, Optional

from pydantic import BaseModel, Field


class BetaConsentAcceptance(BaseModel):
    accepted: Literal[True]


class BetaConsentStatusResponse(BaseModel):
    policy_version: str
    consent_required: bool
    has_consent: bool
    accepted_at: Optional[datetime] = None
    disclosure: Dict[str, Any]


class BetaFeedbackRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    page_path: Optional[str] = Field(default=None, max_length=500)
    error_code: Optional[str] = Field(default=None, max_length=100)


class BetaFeedbackResponse(BaseModel):
    id: int
    created_at: datetime


class BetaDataDeletionResponse(BaseModel):
    message: str
    revoked_google_accounts: int
    google_revocation_failures: int
