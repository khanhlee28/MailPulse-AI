"""Google-only public signup remains usable without an email provider."""
import json
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit

import pytest

from test_private_beta_security import api, _start_google_login, _claims
from app.core.config import Settings, settings
from app.models.security import AuditLog, GoogleIdentity
from app.models.user import User
from app.services.google_oauth_service import GoogleOAuthService
from app.services.transactional_mail_service import TransactionalMailService


@pytest.fixture
def google_only(api, monkeypatch):
    monkeypatch.setattr(settings, "PUBLIC_REGISTRATION_ENABLED", True)
    monkeypatch.setattr(settings, "PASSWORD_AUTH_ENABLED", False)
    monkeypatch.setattr(settings, "GOOGLE_CLIENT_ID", "test.apps.googleusercontent.com")
    monkeypatch.setattr(settings, "GOOGLE_CLIENT_SECRET", "test-secret")
    monkeypatch.setattr(settings, "BREVO_API_KEY", "")
    monkeypatch.setattr(settings, "RESEND_API_KEY", "")
    monkeypatch.setattr(settings, "MAIL_FROM", "")
    return api


def test_google_only_signup_issues_session_and_records_consent_without_sending_mail(google_only):
    client, sessions = google_only
    with patch.object(TransactionalMailService, "send") as mail:
        state, proof = _start_google_login(client)
        with patch.object(GoogleOAuthService, "exchange_code", return_value={"id_token": "test"}), patch.object(
            GoogleOAuthService, "verify_id_token", return_value=_claims("google-only@example.test")
        ):
            response = client.post("/api/auth/google-login/complete", json={
                "state": state, "browser_nonce": proof["browser_nonce"],
                "code_verifier": proof["code_verifier"], "accept_terms": True,
            })
        assert response.status_code == 200, response.text
        tokens = response.json()
        headers = {"Authorization": f"Bearer {tokens['access_token']}"}
        assert client.get("/api/users/me", headers=headers).status_code == 200
        assert client.post("/api/auth/refresh", json={"refresh_token": tokens["refresh_token"]}).status_code == 200
        mail.assert_not_called()
    with sessions() as db:
        assert db.query(User).one().is_verified
        assert db.query(GoogleIdentity).one().user_id == tokens["user"]["id"]
        audit = db.query(AuditLog).filter(AuditLog.action == "REGISTER_GOOGLE").one()
        assert json.loads(audit.details)["terms_accepted"] is True


@pytest.mark.parametrize("path", ["register", "login", "forgot-password", "reset-password", "change-password", "verify-email", "resend-verification"])
def test_google_only_blocks_password_endpoints_even_when_called_directly(google_only, path):
    client, sessions = google_only
    with patch.object(TransactionalMailService, "send") as mail:
        for prefix in ("/api", "/api/v1"):
            response = client.post(f"{prefix}/auth/{path}", json={})
            assert response.status_code == 403, response.text
            assert "Google" in response.json()["detail"]
        mail.assert_not_called()
    with sessions() as db:
        assert db.query(User).count() == 0


def test_google_only_capabilities_and_scopes(google_only):
    client, _ = google_only
    config = client.get("/api/auth/config").json()
    assert config["public_registration_enabled"] and not config["invite_required"]
    assert config["google_signin_available"]
    assert not config["password_auth_enabled"]
    assert not config["email_verification_required"]
    assert not config["password_reset_available"]
    url = GoogleOAuthService().get_authorization_url("state", "nonce", "challenge", is_connect=False)
    assert set(parse_qs(urlsplit(url).query)["scope"][0].split()) == {"openid", "email", "profile"}


def test_google_only_cloud_startup_requires_google_credentials_but_not_mail():
    configured = Settings(
        _env_file=None, ENVIRONMENT="production", PUBLIC_REGISTRATION_ENABLED=True,
        PASSWORD_AUTH_ENABLED=False,
        DATABASE_URL="postgresql://test:unused@neon.example.test/neondb?sslmode=require",
        FRONTEND_URL="https://demo.example.test", GOOGLE_CLIENT_ID="test.apps.googleusercontent.com",
        GOOGLE_CLIENT_SECRET="test-secret", BETA_OPERATOR_NAME="Test operator",
        BETA_CONTACT_EMAIL="support@example.test", BACKEND_REGION="Singapore",
        BETA_DATABASE_PROVIDER="Neon", BETA_DATABASE_REGION="Singapore",
        BETA_SUBPROCESSORS="Vercel, Render, Neon, Google",
    )
    configured.validate_private_beta_settings()
    configured.GOOGLE_CLIENT_SECRET = ""
    with pytest.raises(RuntimeError, match="Google OAuth credentials"):
        configured.validate_private_beta_settings()
