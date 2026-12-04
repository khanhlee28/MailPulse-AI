from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.api.deps import get_current_active_user, get_client_ip, get_user_agent, require_beta_consent
from app.db.session import get_db
from app.models.user import User
from app.schemas.sync import SyncSummaryResponse, SyncStatusResponse
from app.services.gmail_sync_service import GmailSyncService

router = APIRouter(prefix="/connected-accounts", tags=["Gmail Sync Engine"])

@router.post(
    "/{account_id}/sync/initial",
    response_model=SyncSummaryResponse,
    dependencies=[Depends(require_beta_consent)],
    summary="Run initial full sync on a connected Gmail account"
)
def run_initial_sync(
    account_id: int,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    ip_address = get_client_ip(request)
    user_agent = get_user_agent(request)
    service = GmailSyncService(db)
    return service.initial_sync(
        account_id=account_id,
        user_id=current_user.id,
        max_messages=50,
        ip_address=ip_address,
        user_agent=user_agent,
    )


@router.post(
    "/{account_id}/sync",
    response_model=SyncSummaryResponse,
    dependencies=[Depends(require_beta_consent)],
    summary="Run incremental sync on a connected Gmail account"
)
def run_incremental_sync(
    account_id: int,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    ip_address = get_client_ip(request)
    user_agent = get_user_agent(request)
    service = GmailSyncService(db)
    return service.incremental_sync(
        account_id=account_id,
        user_id=current_user.id,
        ip_address=ip_address,
        user_agent=user_agent,
    )


@router.get(
    "/{account_id}/sync/status",
    response_model=SyncStatusResponse,
    dependencies=[Depends(require_beta_consent)],
    summary="Get current sync status and metadata for a connected Gmail account"
)
def get_sync_status(
    account_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = GmailSyncService(db)
    return service.get_sync_status(
        account_id=account_id,
        user_id=current_user.id,
    )
