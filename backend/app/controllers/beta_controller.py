from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.api.deps import get_current_active_user, get_client_ip
from app.core.beta import BETA_POLICY_VERSION, consent_disclosure
from app.core.config import settings
from app.db.session import get_db
from app.models.user import User
from app.schemas.beta import (
    BetaConsentAcceptance,
    BetaConsentStatusResponse,
    BetaDataDeletionResponse,
    BetaFeedbackRequest,
    BetaFeedbackResponse,
)
from app.services.beta_service import BetaService

router = APIRouter(prefix="/beta", tags=["Private Beta"])


@router.get("/consent-status", response_model=BetaConsentStatusResponse)
def get_consent_status(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    accepted_at, has_consent = BetaService(db).consent_status(current_user.id)
    required = settings.is_private_beta
    return BetaConsentStatusResponse(
        policy_version=BETA_POLICY_VERSION,
        consent_required=required,
        has_consent=has_consent or not required,
        accepted_at=accepted_at,
        disclosure=consent_disclosure(),
    )


@router.post("/consent", response_model=BetaConsentStatusResponse)
def accept_consent(
    payload: BetaConsentAcceptance,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    consent = BetaService(db).accept_consent(
        user_id=current_user.id,
        ip_address=get_client_ip(request),
    )
    return BetaConsentStatusResponse(
        policy_version=consent.policy_version,
        consent_required=settings.is_private_beta,
        has_consent=True,
        accepted_at=consent.accepted_at,
        disclosure=consent_disclosure(),
    )


@router.post("/feedback", response_model=BetaFeedbackResponse, status_code=201)
def submit_feedback(
    payload: BetaFeedbackRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    feedback = BetaService(db).save_feedback(
        user_id=current_user.id,
        message=payload.message,
        page_path=payload.page_path,
        error_code=payload.error_code,
    )
    return BetaFeedbackResponse(id=feedback.id, created_at=feedback.created_at)


@router.delete("/my-data", response_model=BetaDataDeletionResponse)
def delete_my_beta_data(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    revoked, revocation_failures = BetaService(db).delete_user_data(current_user)
    return BetaDataDeletionResponse(
        message="Private Beta account and locally stored test data were deleted.",
        revoked_google_accounts=revoked,
        google_revocation_failures=revocation_failures,
    )
