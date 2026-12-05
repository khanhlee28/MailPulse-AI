from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Request, Query, status
from sqlalchemy.orm import Session

from app.api.deps import (
    get_current_active_user,
    get_client_ip,
    get_user_agent,
    require_ai_processing,
    require_beta_consent,
)
from app.core.rate_limiter import rate_limit_beta_ai
from app.db.session import get_db
from app.models.user import User
from app.schemas.analysis import (
    EmailAnalysisResponse,
    BatchAnalyzeRequest,
    BatchAnalyzeResponse,
    ExtractedActionResponse,
    ActionStatusUpdateRequest,
    DeadlineResponse,
    DeadlineStatusUpdateRequest,
    DashboardSummaryResponse,
)
from app.services.email_analysis_service import EmailAnalysisService
from app.repositories.action_repository import ActionRepository
from app.repositories.deadline_repository import DeadlineRepository

router = APIRouter(tags=["AI Email Intelligence Engine"])

# --- Email Analysis Endpoints ---

@router.post(
    "/emails/{message_id}/analyze",
    response_model=EmailAnalysisResponse,
    dependencies=[
        Depends(require_beta_consent),
        Depends(require_ai_processing),
        Depends(rate_limit_beta_ai),
    ],
    summary="Analyze a single email using AI Intelligence Engine"
)
def analyze_single_email(
    message_id: int,
    request: Request,
    force: bool = Query(False, description="Force re-analysis even if completed"),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = EmailAnalysisService(db)
    return service.analyze_single_email(
        message_id=message_id,
        user_id=current_user.id,
        force=force,
        ip_address=get_client_ip(request),
        user_agent=get_user_agent(request),
    )


@router.post(
    "/emails/analyze-batch",
    response_model=BatchAnalyzeResponse,
    dependencies=[
        Depends(require_beta_consent),
        Depends(require_ai_processing),
        Depends(rate_limit_beta_ai),
    ],
    summary="Analyze a batch of up to 20 emails"
)
def analyze_batch_emails(
    payload: BatchAnalyzeRequest,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = EmailAnalysisService(db)
    return service.analyze_batch(
        message_ids=payload.message_ids,
        user_id=current_user.id,
        force=payload.force,
        ip_address=get_client_ip(request),
        user_agent=get_user_agent(request),
    )


@router.get(
    "/emails/{message_id}/analysis",
    response_model=EmailAnalysisResponse,
    summary="Get saved AI analysis for an email"
)
def get_email_analysis(
    message_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = EmailAnalysisService(db)
    return service.get_email_analysis(message_id=message_id, user_id=current_user.id)


# --- Actions Endpoints ---

@router.get(
    "/actions",
    response_model=List[ExtractedActionResponse],
    summary="List extracted action items for current user"
)
def list_actions(
    status: Optional[str] = Query(None, description="Filter by status: pending, in_progress, completed"),
    account_id: Optional[int] = Query(None, description="Filter by connected account ID"),
    limit: int = Query(100, ge=1, le=200),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    repo = ActionRepository(db)
    actions = repo.list_by_user(user_id=current_user.id, status=status, account_id=account_id, limit=limit)
    res = []
    for a in actions:
        res.append(ExtractedActionResponse(
            id=a.id,
            email_message_id=a.email_message_id,
            analysis_id=a.analysis_id,
            title=a.title,
            description=a.description,
            assignee=a.assignee,
            status=a.status,
            confidence=a.confidence,
            created_at=a.created_at,
            email_subject=a.message.subject if a.message else None,
            account_email=a.message.connected_account.email_address if a.message and a.message.connected_account else None,
        ))
    return res


@router.patch(
    "/actions/{action_id}/status",
    response_model=ExtractedActionResponse,
    summary="Update status of an action item"
)
def update_action_status(
    action_id: int,
    payload: ActionStatusUpdateRequest,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = EmailAnalysisService(db)
    return service.update_action_status(
        action_id=action_id,
        user_id=current_user.id,
        new_status=payload.status,
        ip_address=get_client_ip(request),
        user_agent=get_user_agent(request),
    )


# --- Actions Delete ---

@router.delete(
    "/actions/{action_id}",
    summary="Delete an action item"
)
def delete_action(
    action_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    repo = ActionRepository(db)
    action = repo.get_by_id_and_user(action_id, current_user.id)
    if not action:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Action not found")
    repo.delete_by_id(action)
    return {"message": "Action deleted successfully"}


# --- Deadlines Endpoints ---

@router.get(
    "/deadlines",
    response_model=List[DeadlineResponse],
    summary="List extracted deadlines for current user"
)
def list_deadlines(
    status: Optional[str] = Query(None, description="Filter by status: upcoming, overdue, completed"),
    account_id: Optional[int] = Query(None, description="Filter by connected account ID"),
    limit: int = Query(100, ge=1, le=200),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    repo = DeadlineRepository(db)
    deadlines = repo.list_by_user(user_id=current_user.id, status=status, account_id=account_id, limit=limit)
    res = []
    for d in deadlines:
        res.append(DeadlineResponse(
            id=d.id,
            email_message_id=d.email_message_id,
            action_id=d.action_id,
            raw_deadline_text=d.raw_deadline_text,
            deadline_at=d.deadline_at,
            timezone=d.timezone,
            status=d.status,
            confidence=d.confidence,
            created_at=d.created_at,
            email_subject=d.message.subject if d.message else None,
            account_email=d.message.connected_account.email_address if d.message and d.message.connected_account else None,
        ))
    return res


@router.patch(
    "/deadlines/{deadline_id}/status",
    response_model=DeadlineResponse,
    summary="Update status of an extracted deadline"
)
def update_deadline_status(
    deadline_id: int,
    payload: DeadlineStatusUpdateRequest,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = EmailAnalysisService(db)
    return service.update_deadline_status(
        deadline_id=deadline_id,
        user_id=current_user.id,
        new_status=payload.status,
        ip_address=get_client_ip(request),
        user_agent=get_user_agent(request),
    )


# --- Deadlines Delete ---

@router.delete(
    "/deadlines/{deadline_id}",
    summary="Delete an extracted deadline"
)
def delete_deadline(
    deadline_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    repo = DeadlineRepository(db)
    deadline = repo.get_by_id_and_user(deadline_id, current_user.id)
    if not deadline:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Deadline not found")
    repo.delete_by_id(deadline)
    return {"message": "Deadline deleted successfully"}


# --- Dashboard Summary ---

@router.get(
    "/dashboard/summary",
    response_model=DashboardSummaryResponse,
    summary="Get aggregated counts for dashboard cards"
)
def get_dashboard_summary(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = EmailAnalysisService(db)
    return service.get_dashboard_summary(user_id=current_user.id)
