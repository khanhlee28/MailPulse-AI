from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.api.deps import get_current_active_user, get_client_ip, get_user_agent
from app.core.beta import AI_POLICY_VERSION, BETA_POLICY_VERSION, consent_disclosure
from app.core.config import settings
from app.db.session import get_db
from app.models.user import User
from app.schemas.beta import (
    BetaConsentAcceptance,
    BetaConsentStatusResponse,
    BetaDataDeletionResponse,
    BetaFeedbackRequest,
    BetaFeedbackResponse,
    AIProcessingConsentResponse,
    AIProcessingConsentUpdate,
)
from app.services.beta_service import BetaService

router = APIRouter(prefix="/beta", tags=["Private Beta"])


@router.get("/consent-status", response_model=BetaConsentStatusResponse)
def get_consent_status(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    accepted_at, has_consent = BetaService(db).consent_status(current_user.id)
    ai_processing_enabled, ai_consent_changed_at = BetaService(db).ai_processing_status(
        current_user.id
    )
    required = settings.is_private_beta
    return BetaConsentStatusResponse(
        policy_version=BETA_POLICY_VERSION,
        consent_required=required,
        has_consent=has_consent or not required,
        accepted_at=accepted_at,
        ai_processing_enabled=ai_processing_enabled,
        ai_policy_version=AI_POLICY_VERSION,
        ai_consent_changed_at=ai_consent_changed_at,
        disclosure=consent_disclosure(),
    )


@router.get("/public-disclosure")
def get_public_disclosure():
    return consent_disclosure()


@router.put("/ai-processing-consent", response_model=AIProcessingConsentResponse)
def set_ai_processing_consent(
    payload: AIProcessingConsentUpdate,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    if payload.enabled and settings.is_private_beta:
        accepted_at, has_consent = BetaService(db).consent_status(current_user.id)
        if not has_consent:
            from fastapi import HTTPException, status

            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "code": "BETA_CONSENT_REQUIRED",
                    "message": "Accept the Private Beta privacy notice before opting in to AI processing.",
                },
            )
    enabled, changed_at, action_name = BetaService(db).set_ai_processing_consent(
        user_id=current_user.id,
        enabled=payload.enabled,
        policy_version=payload.policy_version,
        ip_address=get_client_ip(request),
        user_agent=get_user_agent(request),
    )
    return AIProcessingConsentResponse(
        enabled=enabled,
        action=action_name,
        policy_version=AI_POLICY_VERSION,
        changed_at=changed_at,
    )


@router.post("/consent", response_model=BetaConsentStatusResponse)
def accept_consent(
    payload: BetaConsentAcceptance,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = BetaService(db)
    consent = service.accept_consent(
        user_id=current_user.id,
        ip_address=get_client_ip(request),
    )
    ai_processing_enabled, ai_consent_changed_at = service.ai_processing_status(
        current_user.id
    )
    return BetaConsentStatusResponse(
        policy_version=consent.policy_version,
        consent_required=settings.is_private_beta,
        has_consent=True,
        accepted_at=consent.accepted_at,
        ai_processing_enabled=ai_processing_enabled,
        ai_policy_version=AI_POLICY_VERSION,
        ai_consent_changed_at=ai_consent_changed_at,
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
