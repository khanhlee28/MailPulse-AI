import urllib.parse
from typing import Optional

from fastapi import APIRouter, Depends, Request, status
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from app.api.deps import (
    get_current_active_user,
    get_client_ip,
    get_user_agent,
    require_beta_consent,
    require_gmail_integration,
)
from app.core.config import settings
from app.core.rate_limiter import (
    rate_limit_google_callback,
    rate_limit_google_completion,
    rate_limit_google_start,
)
from app.db.session import get_db
from app.models.user import User
from app.schemas.connected_account import (
    ConnectedAccountResponse,
    GoogleAuthUrlResponse,
    OAuthFlowCompleteRequest,
    OAuthFlowStartRequest,
)
from app.services.oauth_flow_service import OAuthFlowService

router = APIRouter(prefix="/google", tags=["Google OAuth"])
CALLBACK_HEADERS = {
    "Cache-Control": "no-store",
    "Pragma": "no-cache",
    "Referrer-Policy": "no-referrer",
}


@router.get("/login", summary="Open the Google sign-in page")
def login_google():
    return RedirectResponse(
        url=f"{settings.FRONTEND_URL.rstrip('/')}/login",
        status_code=status.HTTP_302_FOUND,
        headers=CALLBACK_HEADERS,
    )


@router.post(
    "/login-url",
    response_model=GoogleAuthUrlResponse,
    dependencies=[Depends(rate_limit_google_start)],
    summary="Start a browser-bound Google sign-in flow",
)
def get_google_login_url(
    req: OAuthFlowStartRequest,
    db: Session = Depends(get_db),
):
    result = OAuthFlowService(db).begin(
        flow_type="login",
        browser_nonce=req.browser_nonce,
        code_challenge=req.code_challenge,
    )
    return GoogleAuthUrlResponse(**result)


@router.post(
    "/connect",
    response_model=GoogleAuthUrlResponse,
    dependencies=[
        Depends(rate_limit_google_start),
        Depends(require_beta_consent),
        Depends(require_gmail_integration),
    ],
    summary="Start a browser-bound Gmail connection",
)
def connect_google(
    req: OAuthFlowStartRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    result = OAuthFlowService(db).begin(
        flow_type="connect",
        user_id=current_user.id,
        browser_nonce=req.browser_nonce,
        code_challenge=req.code_challenge,
    )
    return GoogleAuthUrlResponse(**result)


@router.post(
    "/connect/complete",
    response_model=ConnectedAccountResponse,
    dependencies=[
        Depends(rate_limit_google_completion),
        Depends(require_beta_consent),
        Depends(require_gmail_integration),
    ],
    summary="Complete Gmail connection for the initiating browser and user",
)
def complete_google_connect(
    req: OAuthFlowCompleteRequest,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    return OAuthFlowService(db).complete_connection(
        request=req,
        user_id=current_user.id,
        ip_address=get_client_ip(request),
        user_agent=get_user_agent(request),
    )


@router.get(
    "/callback",
    dependencies=[Depends(rate_limit_google_callback)],
    summary="Receive Google OAuth callback and stage its short-lived authorization code",
)
def google_callback(
    code: Optional[str] = None,
    state: Optional[str] = None,
    error: Optional[str] = None,
    db: Session = Depends(get_db),
):
    flow_type = OAuthFlowService(db).receive_callback(state=state, code=code, error=error)
    frontend_base = settings.FRONTEND_URL.rstrip("/")

    if not flow_type:
        query = urllib.parse.urlencode(
            {"google_error": "invalid_or_expired_state", "google_state": state or ""}
        )
        target = f"{frontend_base}/login?{query}"
    elif error or not code:
        target_path = "/login" if flow_type == "login" else "/settings/accounts"
        query = urllib.parse.urlencode(
            {"google_error": "consent_denied", "google_state": state or ""}
        )
        target = f"{frontend_base}{target_path}?{query}"
    else:
        target_path = "/login" if flow_type == "login" else "/settings/accounts"
        query = urllib.parse.urlencode({"google": "complete", "google_state": state})
        target = f"{frontend_base}{target_path}?{query}"

    return RedirectResponse(
        url=target,
        status_code=status.HTTP_302_FOUND,
        headers=CALLBACK_HEADERS,
    )
