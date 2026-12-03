import hashlib
import hmac
import urllib.parse
from typing import Any, Dict, Optional, Tuple

import httpx
from app.core.config import settings

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_REVOKE_URL = "https://oauth2.googleapis.com/revoke"

GOOGLE_LOGIN_SCOPES = ["openid", "email", "profile"]
GOOGLE_CONNECT_SCOPES = [
    "openid",
    "email",
    "profile",
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/gmail.compose",
]


def has_compose_scope(scopes_str: Optional[str]) -> bool:
    if not scopes_str:
        return False
    scopes_lower = scopes_str.lower()
    return "gmail.compose" in scopes_lower or "mail.google.com" in scopes_lower


class GoogleOAuthService:
    def __init__(self):
        self.client_id = settings.GOOGLE_CLIENT_ID
        self.client_secret = settings.GOOGLE_CLIENT_SECRET
        self.redirect_uri = settings.GOOGLE_REDIRECT_URI

    def get_authorization_url(
        self,
        state: str,
        oidc_nonce: str,
        code_challenge: str,
        is_connect: bool,
    ) -> str:
        scopes = GOOGLE_CONNECT_SCOPES if is_connect else GOOGLE_LOGIN_SCOPES
        params = {
            "client_id": self.client_id,
            "redirect_uri": self.redirect_uri,
            "response_type": "code",
            "scope": " ".join(scopes),
            "access_type": "offline",
            "prompt": "consent" if is_connect else "select_account",
            "state": state,
            "nonce": oidc_nonce,
            "code_challenge": code_challenge,
            "code_challenge_method": "S256",
        }
        return f"{GOOGLE_AUTH_URL}?{urllib.parse.urlencode(params)}"

    def exchange_code(self, code: str, code_verifier: str) -> Dict[str, Any]:
        data = {
            "client_id": self.client_id,
            "client_secret": self.client_secret,
            "code": code,
            "code_verifier": code_verifier,
            "grant_type": "authorization_code",
            "redirect_uri": self.redirect_uri,
        }
        with httpx.Client(timeout=15.0) as client:
            response = client.post(GOOGLE_TOKEN_URL, data=data)
            if response.status_code != 200:
                raise ValueError("Google authorization code exchange failed")
            return response.json()

    def verify_id_token(self, encoded_token: str, expected_nonce_hash: str) -> Dict[str, Any]:
        from google.auth.transport.requests import Request as GoogleRequest
        from google.oauth2 import id_token

        claims = id_token.verify_oauth2_token(encoded_token, GoogleRequest(), self.client_id)
        issuer = claims.get("iss")
        if issuer not in {"accounts.google.com", "https://accounts.google.com"}:
            raise ValueError("Google ID token issuer is invalid")
        token_nonce = claims.get("nonce")
        if (
            not isinstance(token_nonce, str)
            or not hmac.compare_digest(hashlib.sha256(token_nonce.encode("utf-8")).hexdigest(), expected_nonce_hash)
        ):
            raise ValueError("Google ID token nonce is invalid")
        if claims.get("email_verified") is not True:
            raise ValueError("Google did not verify the account email")
        if not isinstance(claims.get("sub"), str) or not claims["sub"]:
            raise ValueError("Google ID token has no subject")
        if not isinstance(claims.get("email"), str) or not claims["email"]:
            raise ValueError("Google ID token has no email")
        return claims

    def revoke_token(self, token: str) -> bool:
        if not token:
            return False
        try:
            with httpx.Client(timeout=10.0) as client:
                response = client.post(GOOGLE_REVOKE_URL, params={"token": token})
                return response.status_code == 200
        except httpx.HTTPError:
            return False
