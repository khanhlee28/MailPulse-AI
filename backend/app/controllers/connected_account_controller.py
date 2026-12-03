from typing import List
from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy.orm import Session

from app.api.deps import (
    get_current_active_user,
    get_client_ip,
    get_user_agent,
)
from app.db.session import get_db
from app.models.user import User
from app.schemas.connected_account import (
    ConnectedAccountResponse,
    UpdateSyncRequest,
    GoogleAuthUrlResponse,
)
from app.services.connected_account_service import ConnectedAccountService
from app.services.google_oauth_service import GoogleOAuthService

router = APIRouter(prefix="/connected-accounts", tags=["Connected Accounts"])

@router.get(
    "",
    response_model=List[ConnectedAccountResponse],
    summary="List all connected Gmail accounts for current user"
)
def list_connected_accounts(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = ConnectedAccountService(db)
    return service.get_user_accounts(current_user.id)


@router.get(
    "/{account_id}",
    response_model=ConnectedAccountResponse,
    summary="Get detail of a connected Gmail account"
)
def get_connected_account(
    account_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = ConnectedAccountService(db)
    return service.get_account_detail(current_user.id, account_id)


@router.patch(
    "/{account_id}/default",
    response_model=ConnectedAccountResponse,
    summary="Set a connected Gmail account as primary/default"
)
def set_default_account(
    account_id: int,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    ip_address = get_client_ip(request)
    user_agent = get_user_agent(request)
    service = ConnectedAccountService(db)
    return service.set_default_account(
        user_id=current_user.id,
        account_id=account_id,
        ip_address=ip_address,
        user_agent=user_agent,
    )


@router.patch(
    "/{account_id}/sync",
    response_model=ConnectedAccountResponse,
    summary="Toggle sync enabled state for a connected Gmail account"
)
def toggle_sync_enabled(
    account_id: int,
    req: UpdateSyncRequest,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    ip_address = get_client_ip(request)
    user_agent = get_user_agent(request)
    service = ConnectedAccountService(db)
    return service.update_sync_enabled(
        user_id=current_user.id,
        account_id=account_id,
        sync_enabled=req.sync_enabled,
        ip_address=ip_address,
        user_agent=user_agent,
    )


@router.delete(
    "/{account_id}",
    summary="Disconnect a Gmail account and revoke access; purge=true also deletes its stored data"
)
def disconnect_account(
    account_id: int,
    request: Request,
    purge: bool = Query(False, description="Also delete every stored email, summary, task, deadline and draft of this account"),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    ip_address = get_client_ip(request)
    user_agent = get_user_agent(request)
    service = ConnectedAccountService(db)
    return service.disconnect_account(
        user_id=current_user.id,
        account_id=account_id,
        ip_address=ip_address,
        user_agent=user_agent,
        purge=purge,
    )


@router.post(
    "/{account_id}/reconnect",
    response_model=GoogleAuthUrlResponse,
    summary="Initiate reconnection for a disconnected or expired account"
)
def reconnect_account(
    account_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = ConnectedAccountService(db)
    # Verify account ownership first
    service.get_account_detail(current_user.id, account_id)
    
    oauth_service = GoogleOAuthService()
    url, state = oauth_service.get_authorization_url(current_user.id)
    return GoogleAuthUrlResponse(authorization_url=url, state=state)
