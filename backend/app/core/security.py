import hashlib
from datetime import datetime, timedelta, timezone
from typing import Any, Optional, Union
import bcrypt
import jwt
from cryptography.fernet import Fernet
from app.core.config import settings

def hash_token(token: str) -> str:
    """Hash token using SHA-256 for secure database storage."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()

_PLACEHOLDER_SECRETS = {"", "replace-with-secure-jwt-secret", "replace-with-valid-fernet-key"}


def _require_secure_settings() -> Fernet:
    """Fail fast on missing/invalid secrets instead of silently generating throwaway keys.

    A random Fernet key created at startup would make every stored Google token
    undecryptable after the next restart, and an empty JWT secret is insecure.
    """
    if settings.JWT_SECRET_KEY.strip() in _PLACEHOLDER_SECRETS:
        raise RuntimeError(
            "JWT_SECRET_KEY is missing or still a placeholder. Set a long random value in backend/.env, "
            "e.g. python -c \"import secrets; print(secrets.token_urlsafe(48))\""
        )
    if settings.is_cloud_environment and (
        len(settings.JWT_SECRET_KEY.encode()) < 32
        or settings.JWT_SECRET_KEY.lower().startswith(("replace", "your-", "change"))
    ):
        raise RuntimeError("Cloud JWT_SECRET_KEY must be a random secret of at least 32 bytes.")
    key = settings.TOKEN_ENCRYPTION_KEY.strip()
    if key in _PLACEHOLDER_SECRETS:
        raise RuntimeError(
            "TOKEN_ENCRYPTION_KEY is missing or still a placeholder. Generate one with: "
            "python -c \"from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())\""
        )
    try:
        return Fernet(key.encode())
    except Exception as exc:
        raise RuntimeError(
            "TOKEN_ENCRYPTION_KEY is not a valid Fernet key (32 url-safe base64-encoded bytes)."
        ) from exc


# Initialize Fernet cipher with key from settings (raises at startup if misconfigured)
cipher_suite = _require_secure_settings()

def hash_password(password: str) -> str:
    """Hash password using bcrypt directly for rock-solid Python 3.11/3.12 compatibility."""
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify password against bcrypt hash."""
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))
    except Exception:
        return False

import uuid

def create_access_token(subject: Union[str, Any], expires_delta: Optional[timedelta] = None, *, token_version: int = 0) -> str:
    """Generate JWT Access Token."""
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode = {
        "exp": expire,
        "sub": str(subject),
        "type": "access",
        "ver": token_version,
        "jti": str(uuid.uuid4())
    }
    encoded_jwt = jwt.encode(to_encode, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    return encoded_jwt

def create_refresh_token(subject: Union[str, Any], expires_delta: Optional[timedelta] = None, *, token_version: int = 0) -> str:
    """Generate JWT Refresh Token."""
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
        
    to_encode = {
        "exp": expire,
        "sub": str(subject),
        "type": "refresh",
        "ver": token_version,
        "jti": str(uuid.uuid4())
    }
    encoded_jwt = jwt.encode(to_encode, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    return encoded_jwt

def decode_token(token: str) -> Optional[dict]:
    """Decode and validate JWT token."""
    try:
        payload = jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
        return payload
    except jwt.PyJWTError:
        return None

def encrypt_token(token: str) -> str:
    """Encrypt sensitive OAuth access/refresh tokens before storing in database."""
    if not token:
        return ""
    encrypted = cipher_suite.encrypt(token.encode("utf-8"))
    return encrypted.decode("utf-8")

def decrypt_token(encrypted_token: str) -> str:
    """Decrypt stored OAuth access/refresh tokens."""
    if not encrypted_token:
        return ""
    try:
        decrypted = cipher_suite.decrypt(encrypted_token.encode("utf-8"))
        return decrypted.decode("utf-8")
    except Exception:
        return ""
