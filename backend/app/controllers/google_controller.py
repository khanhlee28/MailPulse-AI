import secrets
import jwt
import urllib.parse
from typing import Optional
from fastapi import APIRouter, Depends, Request, status
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from app.api.deps import (
    get_current_active_user,
    get_client_ip,
    get_user_agent,
)
from app.core.config import settings
from app.core.security import hash_password
from app.db.session import get_db
from app.models.user import User
from app.repositories.user_repository import UserRepository
from app.schemas.connected_account import GoogleAuthUrlResponse
from app.services.google_oauth_service import GoogleOAuthService
from app.services.connected_account_service import ConnectedAccountService
from app.services.auth_service import AuthService

router = APIRouter(prefix="/google", tags=["Google OAuth"])

@router.get(
    "/login",
    summary="Direct 302 redirect to Google OAuth for Sign In"
)
def login_google():
    service = GoogleOAuthService()
    url, _ = service.get_authorization_url(user_id=None)
    return RedirectResponse(url=url, status_code=status.HTTP_302_FOUND)


@router.get(
    "/login-url",
    response_model=GoogleAuthUrlResponse,
    summary="Get Google OAuth Authorization URL for Login"
)
def get_google_login_url():
    service = GoogleOAuthService()
    url, state = service.get_authorization_url(user_id=None)
    return GoogleAuthUrlResponse(authorization_url=url, state=state)


@router.get(
    "/connect",
    response_model=GoogleAuthUrlResponse,
    summary="Get Google OAuth Authorization URL for current user"
)
def connect_google(
    current_user: User = Depends(get_current_active_user),
):
    service = GoogleOAuthService()
    url, state = service.get_authorization_url(current_user.id)
    return GoogleAuthUrlResponse(authorization_url=url, state=state)


@router.get(
    "/callback",
    summary="Google OAuth 2.0 redirect callback handler (supports both login and connect)"
)
def google_callback(
    request: Request,
    code: Optional[str] = None,
    state: Optional[str] = None,
    error: Optional[str] = None,
    db: Session = Depends(get_db),
):
    ip_address = get_client_ip(request)
    user_agent = get_user_agent(request)
    frontend_base = settings.FRONTEND_URL.rstrip("/")

    # Detect if this is a login flow
    is_login_flow = False
    try:
        if state:
            decoded_state = jwt.decode(
                state,
                settings.JWT_SECRET_KEY,
                algorithms=[settings.JWT_ALGORITHM],
                options={"verify_signature": True, "verify_exp": False}
            )
            if decoded_state.get("type") == "google_login_state" or decoded_state.get("sub") == "login":
                is_login_flow = True
    except Exception:
        pass

    redirect_target = f"{frontend_base}/login" if is_login_flow else f"{frontend_base}/settings/accounts"

    if error:
        error_param = urllib.parse.quote(error)
        return RedirectResponse(
            url=f"{redirect_target}?google_error={error_param}",
            status_code=status.HTTP_302_FOUND,
        )

    if not code or not state:
        return RedirectResponse(
            url=f"{redirect_target}?google_error=missing_code_or_state",
            status_code=status.HTTP_302_FOUND,
        )

    oauth_service = GoogleOAuthService()
    service = ConnectedAccountService(db)

    if is_login_flow:
        # Validate state (one-time consume)
        val_res = oauth_service.validate_state(state)
        if val_res is None:
            return RedirectResponse(
                url=f"{redirect_target}?google_error=invalid_or_expired_state",
                status_code=status.HTTP_302_FOUND,
            )

        try:
            token_data = oauth_service.exchange_code(code)
            raw_access = token_data.get("access_token")
            user_info = oauth_service.get_user_info(raw_access)
            google_email = user_info.get("email", "").strip().lower()
            google_name = user_info.get("name")

            if not google_email:
                return RedirectResponse(
                    url=f"{redirect_target}?google_error=email_not_provided_by_google",
                    status_code=status.HTTP_302_FOUND,
                )

            user_repo = UserRepository(db)
            user = user_repo.get_by_email(google_email)
            if not user:
                user = user_repo.create(
                    email=google_email,
                    hashed_password=hash_password(secrets.token_urlsafe(32)),
                    full_name=google_name or google_email.split('@')[0]
                )

            # Connect Google Gmail account for this user
            try:
                service.handle_google_callback(
                    code=code,
                    state=state,
                    ip_address=ip_address,
                    user_agent=user_agent,
                    override_user_id=user.id
                )
            except Exception:
                pass

            auth_service = AuthService(db)
            token_resp = auth_service._generate_token_response(user)
            return RedirectResponse(
                url=f"{frontend_base}/login?token={token_resp.access_token}&refresh_token={token_resp.refresh_token}",
                status_code=status.HTTP_302_FOUND,
            )
        except Exception as exc:
            err_msg = getattr(exc, "detail", str(exc))
            encoded_err = urllib.parse.quote(str(err_msg))
            return RedirectResponse(
                url=f"{redirect_target}?google_error={encoded_err}",
                status_code=status.HTTP_302_FOUND,
            )

    # Standard account connect flow (for already authenticated users)
    try:
        account = service.handle_google_callback(
            code=code,
            state=state,
            ip_address=ip_address,
            user_agent=user_agent,
        )
        email_param = urllib.parse.quote(account.email_address)
        return RedirectResponse(
            url=f"{redirect_target}?google=connected&account={email_param}",
            status_code=status.HTTP_302_FOUND,
        )
    except Exception as exc:
        err_msg = getattr(exc, "detail", str(exc))
        encoded_err = urllib.parse.quote(str(err_msg))
        return RedirectResponse(
            url=f"{redirect_target}?google_error={encoded_err}",
            status_code=status.HTTP_302_FOUND,
        )

