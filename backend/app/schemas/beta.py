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
    ai_processing_enabled: bool = False
    ai_policy_version: str
    ai_consent_changed_at: Optional[datetime] = None
    disclosure: Dict[str, Any]


class AIProcessingConsentUpdate(BaseModel):
    enabled: bool
    policy_version: str = Field(min_length=1, max_length=50)


class AIProcessingConsentResponse(BaseModel):
    enabled: bool
    action: Optional[str] = None
    policy_version: str
    changed_at: Optional[datetime] = None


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
