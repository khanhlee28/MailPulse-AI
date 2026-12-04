from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.api.deps import (
    get_current_active_user,
    get_client_ip,
    get_user_agent,
    security_scheme,
)
from app.core.rate_limiter import (
    rate_limit_forgot_password,
    rate_limit_google_completion,
    rate_limit_login,
    rate_limit_refresh,
    rate_limit_register,
)
from app.core.security import decode_token
from app.core.config import settings
from app.db.session import get_db
from app.models.user import User
from app.schemas.auth import (
    RegisterRequest,
    LoginRequest,
    TokenResponse,
    RefreshTokenRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    ChangePasswordRequest,
    MessageResponse,
)
from app.services.auth_service import AuthService
from app.schemas.connected_account import OAuthFlowCompleteRequest
from app.services.oauth_flow_service import OAuthFlowService

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post(
    "/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit_register)],
    summary="Register a new user account"
)
def register(
    req: RegisterRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    ip_address = get_client_ip(request)
    user_agent = get_user_agent(request)
    service = AuthService(db)
    return service.register(req, ip_address=ip_address, user_agent=user_agent)


@router.post(
    "/login",
    response_model=TokenResponse,
    dependencies=[Depends(rate_limit_login)],
    summary="Authenticate user and return access & refresh tokens"
)
def login(
    req: LoginRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    ip_address = get_client_ip(request)
    user_agent = get_user_agent(request)
    service = AuthService(db)
    return service.login(req, ip_address=ip_address, user_agent=user_agent)


@router.post(
    "/quick-login",
    response_model=TokenResponse,
    summary="Instant 1-click login for development and demo users without password"
)
def quick_login(
    req: Optional[dict] = None,
    db: Session = Depends(get_db),
):
    if settings.ENVIRONMENT.lower() != "development" or not settings.DEMO_LOGIN_ENABLED:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found")
    target_email = settings.DEMO_USER_EMAIL.strip().lower()
    if not target_email:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found")
    user = db.query(User).filter(User.email == target_email).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Demo account is unavailable")
    
    service = AuthService(db)
    return service._generate_token_response(user)


@router.post(
    "/google-login/complete",
    response_model=TokenResponse,
    dependencies=[Depends(rate_limit_google_completion)],
    summary="Complete Google sign-in using a browser-bound OAuth transaction"
)
def complete_google_login(
    req: OAuthFlowCompleteRequest,
    db: Session = Depends(get_db),
):
    return OAuthFlowService(db).complete_login(req)


@router.post(
    "/refresh",
    response_model=TokenResponse,
    dependencies=[Depends(rate_limit_refresh)],
    summary="Refresh access and refresh token pair"
)
def refresh_token(
    req: RefreshTokenRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    ip_address = get_client_ip(request)
    user_agent = get_user_agent(request)
    service = AuthService(db)
    return service.refresh_token(req, ip_address=ip_address, user_agent=user_agent)


@router.post(
    "/logout",
    response_model=MessageResponse,
    summary="Revoke refresh token and logout"
)
def logout(
    req: RefreshTokenRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    ip_address = get_client_ip(request)
    user_agent = get_user_agent(request)
    
    # Try reading user_id from optional Bearer authorization header if present
    auth_header = request.headers.get("Authorization")
    user_id = None
    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.split(" ", 1)[1]
        payload = decode_token(token)
        if payload and payload.get("sub"):
            try:
                user_id = int(payload.get("sub"))
            except ValueError:
                pass

    service = AuthService(db)
    return service.logout(req, current_user_id=user_id, ip_address=ip_address, user_agent=user_agent)


@router.post(
    "/forgot-password",
    dependencies=[Depends(rate_limit_forgot_password)],
    summary="Request a password reset token"
)
def forgot_password(
    req: ForgotPasswordRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    ip_address = get_client_ip(request)
    user_agent = get_user_agent(request)
    service = AuthService(db)
    return service.forgot_password(req, ip_address=ip_address, user_agent=user_agent)


@router.post(
    "/reset-password",
    response_model=MessageResponse,
    summary="Reset password using a valid reset token"
)
def reset_password(
    req: ResetPasswordRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    ip_address = get_client_ip(request)
    user_agent = get_user_agent(request)
    service = AuthService(db)
    return service.reset_password(req, ip_address=ip_address, user_agent=user_agent)


@router.post(
    "/change-password",
    response_model=MessageResponse,
    summary="Change password for currently authenticated user"
)
def change_password(
    req: ChangePasswordRequest,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    ip_address = get_client_ip(request)
    user_agent = get_user_agent(request)
    service = AuthService(db)
    return service.change_password(
        user=current_user,
        req=req,
        ip_address=ip_address,
        user_agent=user_agent,
    )
