from typing import Optional
import ipaddress
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.core.security import decode_token
from app.core.config import settings
from app.core.beta import BETA_POLICY_VERSION, ensure_beta_email_allowed
from app.db.session import get_db
from app.models.beta import BetaConsent
from app.services.beta_service import require_ai_processing_enabled
from app.models.user import User
from app.repositories.user_repository import UserRepository

# HTTPBearer extracts Bearer token cleanly from Authorization header
security_scheme = HTTPBearer(auto_error=False)

def get_client_ip(request: Request) -> Optional[str]:
    peer = request.client.host if request.client else None
    if not peer:
        return None

    try:
        peer_ip = ipaddress.ip_address(peer)
    except (TypeError, ValueError):
        return peer

    configured_proxies = [
        item.strip()
        for item in settings.TRUSTED_PROXY_IPS.split(",")
        if item.strip()
    ]
    try:
        trusted_networks = [
            ipaddress.ip_network(item, strict=False)
            for item in configured_proxies
        ]
    except ValueError as exc:
        raise RuntimeError("TRUSTED_PROXY_IPS contains an invalid IP address or network") from exc

    if not any(peer_ip in network for network in trusted_networks):
        return str(peer_ip)

    forwarded = request.headers.get("x-forwarded-for")
    if not forwarded:
        return str(peer_ip)
    try:
        forwarded_ips = [ipaddress.ip_address(item.strip()) for item in forwarded.split(",")]
    except (ValueError, TypeError):
        return str(peer_ip)

    for forwarded_ip in reversed(forwarded_ips):
        if not any(forwarded_ip in network for network in trusted_networks):
            return str(forwarded_ip)
    return str(forwarded_ips[0]) if forwarded_ips else str(peer_ip)

def get_user_agent(request: Request) -> Optional[str]:
    return request.headers.get("user-agent")

def get_current_user(
    auth: Optional[HTTPAuthorizationCredentials] = Depends(security_scheme),
    db: Session = Depends(get_db),
) -> User:
    if not auth or not auth.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials were not provided",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    token = auth.credentials
    payload = decode_token(token)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials or token has expired",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    token_type = payload.get("type")
    if token_type != "access":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token type, access token required",
            headers={"WWW-Authenticate": "Bearer"},
        )

    sub = payload.get("sub")
    if not sub:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token subject is missing",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        user_id = int(sub)
    except (ValueError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid user identification in token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_repo = UserRepository(db)
    user = user_repo.get_by_id(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if type(payload.get("ver", 0)) is not int or payload.get("ver", 0) != user.token_version:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired. Please sign in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    ensure_beta_email_allowed(user.email)
    return user

def get_current_active_user(
    current_user: User = Depends(get_current_user),
) -> User:
    if not current_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Inactive user account"
        )
    if not current_user.is_verified:
        raise HTTPException(status_code=403, detail="Email verification is required.")
    return current_user


def require_beta_consent(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> User:
    if not settings.is_private_beta:
        return current_user

    consent = (
        db.query(BetaConsent)
        .filter(
            BetaConsent.user_id == current_user.id,
            BetaConsent.policy_version == BETA_POLICY_VERSION,
        )
        .first()
    )
    if not consent:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Private Beta consent is required before Gmail sync or AI features.",
        )
    return current_user


def require_gmail_integration() -> None:
    if not settings.gmail_integration_enabled:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "GMAIL_INTEGRATION_UNAVAILABLE",
                "message": "Gmail integration is disabled in this deployment.",
            },
        )


def require_ai_processing(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> User:
    require_ai_processing_enabled(db, current_user.id)
    return current_user
