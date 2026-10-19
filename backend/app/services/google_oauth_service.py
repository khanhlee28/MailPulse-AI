import secrets
import time
import urllib.parse
from typing import Dict, Any, Optional, Tuple
import httpx
import jwt
from app.core.config import settings

# Google OAuth Constants
GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v2/userinfo"
GOOGLE_REVOKE_URL = "https://oauth2.googleapis.com/revoke"

GOOGLE_LOGIN_SCOPES = [
    "openid",
    "email",
    "profile",
]

GOOGLE_CONNECT_SCOPES = [
    "openid",
    "email",
    "profile",
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/gmail.compose",
]

GOOGLE_SCOPES = GOOGLE_CONNECT_SCOPES

def has_compose_scope(scopes_str: Optional[str]) -> bool:
    """Check if the connected account has gmail.compose permission."""
    if not scopes_str:
        return False
    scopes_lower = scopes_str.lower()
    return "gmail.compose" in scopes_lower or "mail.google.com" in scopes_lower

# In-memory store for consumed states to guarantee one-time use
_consumed_states = set()

class GoogleOAuthService:
    def __init__(self):
        self.client_id = settings.GOOGLE_CLIENT_ID
        self.client_secret = settings.GOOGLE_CLIENT_SECRET
        self.redirect_uri = settings.GOOGLE_REDIRECT_URI

    def generate_state(self, user_id: Optional[int] = None) -> str:
        """Generate cryptographically secure signed state bound to current user or login flow."""
        payload = {
            "sub": str(user_id) if user_id is not None else "login",
            "type": "google_oauth_state" if user_id is not None else "google_login_state",
            "nonce": secrets.token_hex(16),
            "iat": int(time.time()),
            "exp": int(time.time()) + 600,  # 10 minutes expiry
        }
        return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)

    def validate_state(self, state: str) -> Optional[int]:
        """Validate state token and return associated user_id (0 for login flow). Enforces one-time use."""
        if not state or state in _consumed_states:
            return None

        try:
            payload = jwt.decode(
                state,
                settings.JWT_SECRET_KEY,
                algorithms=[settings.JWT_ALGORITHM]
            )
            state_type = payload.get("type")
            if state_type not in ["google_oauth_state", "google_login_state"]:
                return None
            
            _consumed_states.add(state)
            sub = payload.get("sub")
            if sub == "login" or state_type == "google_login_state":
                return 0
            return int(sub)
        except Exception:
            return None

    def get_authorization_url(self, user_id: Optional[int] = None, is_connect: bool = False) -> Tuple[str, str]:
        """Build Google OAuth authorization URL.
        - For login (user_id is None): uses standard openid, email, profile so ANY user can sign in without restriction.
        - For account connection (user_id present or is_connect): requests Gmail API read & compose permissions.
        """
        state = self.generate_state(user_id)
        scopes = GOOGLE_CONNECT_SCOPES if (user_id is not None or is_connect) else GOOGLE_LOGIN_SCOPES
        params = {
            "client_id": self.client_id,
            "redirect_uri": self.redirect_uri,
            "response_type": "code",
            "scope": " ".join(scopes),
            "access_type": "offline",
            "prompt": "select_account" if user_id is None else "consent",
            "state": state,
        }
        url = f"{GOOGLE_AUTH_URL}?{urllib.parse.urlencode(params)}"
        return url, state


    def exchange_code(self, code: str) -> Dict[str, Any]:
        """Exchange authorization code for access and refresh tokens."""
        data = {
            "client_id": self.client_id,
            "client_secret": self.client_secret,
            "code": code,
            "grant_type": "authorization_code",
            "redirect_uri": self.redirect_uri,
        }
        with httpx.Client(timeout=15.0) as client:
            resp = client.post(GOOGLE_TOKEN_URL, data=data)
            if resp.status_code != 200:
                raise ValueError(f"Google token exchange failed: {resp.text}")
            return resp.json()

    def get_user_info(self, access_token: str) -> Dict[str, Any]:
        """Fetch Google user profile."""
        headers = {"Authorization": f"Bearer {access_token}"}
        with httpx.Client(timeout=15.0) as client:
            resp = client.get(GOOGLE_USERINFO_URL, headers=headers)
            if resp.status_code != 200:
                raise ValueError(f"Failed to fetch Google user info: {resp.text}")
            return resp.json()

    def revoke_token(self, token: str) -> bool:
        """Attempt to revoke a Google OAuth token."""
        if not token:
            return False
        try:
            with httpx.Client(timeout=10.0) as client:
                resp = client.post(GOOGLE_REVOKE_URL, params={"token": token})
                return resp.status_code == 200
        except Exception:
            return False
