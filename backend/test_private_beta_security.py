import hashlib
import json
import secrets
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from threading import Barrier
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.engine import URL
from starlette.requests import Request

from app.core.config import settings
from app.core.rate_limiter import (
    forgot_password_rate_limiter,
    google_callback_rate_limiter,
    google_completion_rate_limiter,
    google_start_rate_limiter,
    login_rate_limiter,
    register_rate_limiter,
)
from app.core.security import hash_token
from app.db.base import Base
from app.db.session import get_db
import app.models
from app.main import app as fastapi_app, create_app
from app.models.security import GoogleIdentity, RegistrationInviteUse
from app.models.user import User
from app.services.google_oauth_service import GoogleOAuthService
from app.api.deps import get_client_ip


@pytest.fixture
def api(tmp_path, monkeypatch):
    database_path = tmp_path / "private-beta-security.sqlite"
    test_engine = create_engine(
        URL.create("sqlite", database=str(database_path)),
        connect_args={"check_same_thread": False, "timeout": 10},
    )

    @event.listens_for(test_engine, "connect")
    def enable_foreign_keys(connection, _):
        cursor = connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(bind=test_engine)
    test_sessions = sessionmaker(bind=test_engine, autoflush=False, autocommit=False)

    def override_get_db():
        db = test_sessions()
        try:
            yield db
        finally:
            db.close()

    fastapi_app.dependency_overrides[get_db] = override_get_db
    for limiter in (
        forgot_password_rate_limiter,
        google_callback_rate_limiter,
        google_completion_rate_limiter,
        google_start_rate_limiter,
        login_rate_limiter,
        register_rate_limiter,
    ):
        limiter.history.clear()
    monkeypatch.setattr(settings, "ENVIRONMENT", "development")
    monkeypatch.setattr(settings, "PASSWORD_RESET_TEST_MODE", False)
    monkeypatch.setattr(settings, "TRUSTED_PROXY_IPS", "")
    with TestClient(fastapi_app) as client:
        yield client, test_sessions
    fastapi_app.dependency_overrides.pop(get_db, None)
    test_engine.dispose()


def _configure_invite(monkeypatch, email, code, expires_at=None):
    settings.REGISTRATION_INVITES_JSON = json.dumps(
        [
            {
                "email": email,
                "code_hash": hashlib.sha256(code.encode("utf-8")).hexdigest(),
                "expires_at": (
                    expires_at or datetime.now(timezone.utc) + timedelta(hours=1)
                ).isoformat(),
            }
        ]
    )


def _register_payload(email, invite_code=None):
    payload = {
        "email": email,
        "password": "SecurePassword123!",
        "confirm_password": "SecurePassword123!",
        "full_name": "Beta Tester",
    }
    if invite_code is not None:
        payload["invite_code"] = invite_code
    return payload


def _proof():
    verifier = secrets.token_urlsafe(32)
    nonce = secrets.token_urlsafe(32)
    challenge = hashlib.sha256(verifier.encode("ascii")).digest()
    import base64

    return {
        "browser_nonce": nonce,
        "code_verifier": verifier,
        "code_challenge": base64.urlsafe_b64encode(challenge).rstrip(b"=").decode("ascii"),
    }


def _start_google_login(client, proof=None):
    proof = proof or _proof()
    response = client.post(
        "/api/google/login-url",
        json={
            "browser_nonce": proof["browser_nonce"],
            "code_challenge": proof["code_challenge"],
        },
    )
    assert response.status_code == 200, response.text
    state = response.json()["state"]
    callback = client.get(
        "/api/google/callback",
        params={"code": "test-auth-code", "state": state},
        follow_redirects=False,
    )
    assert callback.status_code == 302
    return state, proof


def _complete_google_login(client, state, proof, claims, invite_code=None):
    payload = {
        "state": state,
        "browser_nonce": proof["browser_nonce"],
        "code_verifier": proof["code_verifier"],
    }
    if invite_code is not None:
        payload["invite_code"] = invite_code
    with patch.object(
        GoogleOAuthService,
        "exchange_code",
        return_value={"id_token": "test-id-token"},
    ), patch.object(GoogleOAuthService, "verify_id_token", return_value=claims):
        return client.post("/api/auth/google-login/complete", json=payload)


def _claims(email, subject="google-subject", name="Beta Tester"):
    return {
        "sub": subject,
        "email": email,
        "email_verified": True,
        "name": name,
    }


def test_google_login_existing_identity_needs_no_new_invite(api, monkeypatch):
    client, sessions = api
    email = "google-existing@example.com"
    invite_code = secrets.token_urlsafe(32)
    _configure_invite(monkeypatch, email, invite_code)
    first_state, first_proof = _start_google_login(client)
    claims = _claims(email, "existing-google-subject")

    first = _complete_google_login(client, first_state, first_proof, claims, invite_code)
    assert first.status_code == 200, first.text
    user_id = first.json()["user"]["id"]

    next_state, next_proof = _start_google_login(client)
    second = _complete_google_login(client, next_state, next_proof, claims)

    assert second.status_code == 200, second.text
    assert second.json()["user"]["id"] == user_id
    with sessions() as db:
        assert db.query(User).filter(User.email == email).count() == 1
        assert db.query(GoogleIdentity).filter(
            GoogleIdentity.provider_subject == "existing-google-subject"
        ).count() == 1
        assert db.query(RegistrationInviteUse).count() == 1


@pytest.mark.parametrize(
    "invite_case",
    ["missing", "malformed", "wrong", "expired", "email_mismatch", "replay"],
)
def test_google_signup_requires_valid_unused_email_bound_invite(api, monkeypatch, invite_case):
    client, sessions = api
    email = f"google-{invite_case}@example.com"
    valid_code = secrets.token_urlsafe(32)
    expires_at = datetime.now(timezone.utc) + timedelta(hours=1)
    _configure_invite(monkeypatch, email, valid_code, expires_at)

    submitted_code = valid_code
    if invite_case == "missing":
        submitted_code = None
    elif invite_case == "malformed":
        submitted_code = "not a valid code"
    elif invite_case == "wrong":
        submitted_code = secrets.token_urlsafe(32)
    elif invite_case == "expired":
        _configure_invite(
            monkeypatch,
            email,
            valid_code,
            datetime.now(timezone.utc) - timedelta(seconds=1),
        )
    elif invite_case == "email_mismatch":
        _configure_invite(monkeypatch, "other@example.com", valid_code, expires_at)
    elif invite_case == "replay":
        first_state, first_proof = _start_google_login(client)
        first = _complete_google_login(
            client,
            first_state,
            first_proof,
            _claims(email, "first-google-subject"),
            valid_code,
        )
        assert first.status_code == 200, first.text
        with sessions() as db:
            db.delete(db.query(User).filter(User.email == email).one())
            db.commit()

    state, proof = _start_google_login(client)
    response = _complete_google_login(
        client,
        state,
        proof,
        _claims(email, f"subject-{invite_case}"),
        submitted_code,
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Google sign-in could not be completed. Please start again."
    with sessions() as db:
        assert db.query(User).filter(User.email == email).count() == 0
        assert db.query(GoogleIdentity).filter(
            GoogleIdentity.provider_subject == f"subject-{invite_case}"
        ).count() == 0


def test_google_signup_commits_user_identity_and_invite_use_together(api, monkeypatch):
    client, sessions = api
    email = "google-atomic@example.com"
    invite_code = secrets.token_urlsafe(32)
    _configure_invite(monkeypatch, email, invite_code)
    state, proof = _start_google_login(client)

    response = _complete_google_login(
        client,
        state,
        proof,
        _claims(email, "atomic-google-subject"),
        invite_code,
    )

    assert response.status_code == 200, response.text
    with sessions() as db:
        user = db.query(User).filter(User.email == email).one()
        identity = db.query(GoogleIdentity).filter(
            GoogleIdentity.provider_subject == "atomic-google-subject"
        ).one()
        invite_use = db.query(RegistrationInviteUse).one()
        assert identity.user_id == user.id
        assert invite_use.code_hash == hashlib.sha256(invite_code.encode()).hexdigest()


def test_google_signup_concurrent_completion_consumes_invite_once(api, monkeypatch):
    client, sessions = api
    email = "google-race@example.com"
    invite_code = secrets.token_urlsafe(32)
    _configure_invite(monkeypatch, email, invite_code)
    first_state, first_proof = _start_google_login(client)
    second_state, second_proof = _start_google_login(client)
    claims = _claims(email, "google-race-subject")
    barrier = Barrier(2)

    def complete(state, proof):
        barrier.wait(timeout=5)
        payload = {
            "state": state,
            "browser_nonce": proof["browser_nonce"],
            "code_verifier": proof["code_verifier"],
            "invite_code": invite_code,
        }
        return client.post("/api/auth/google-login/complete", json=payload)

    with patch.object(
        GoogleOAuthService,
        "exchange_code",
        return_value={"id_token": "test-id-token"},
    ), patch.object(GoogleOAuthService, "verify_id_token", return_value=claims):
        with ThreadPoolExecutor(max_workers=2) as pool:
            responses = list(
                pool.map(
                    lambda args: complete(*args),
                    [(first_state, first_proof), (second_state, second_proof)],
                )
            )

    assert all(response.status_code in {200, 403, 409} for response in responses)
    with sessions() as db:
        assert db.query(User).filter(User.email == email).count() == 1
        assert db.query(GoogleIdentity).filter(
            GoogleIdentity.provider_subject == "google-race-subject"
        ).count() == 1
        assert db.query(RegistrationInviteUse).count() == 1


def test_register_invite_is_consumed_once_under_concurrent_requests(api, monkeypatch):
    client, sessions = api
    email = "register-race@example.com"
    invite_code = secrets.token_urlsafe(32)
    _configure_invite(monkeypatch, email, invite_code)
    barrier = Barrier(2)
    payload = _register_payload(email, invite_code)

    def register():
        barrier.wait(timeout=5)
        return client.post("/api/auth/register", json=payload)

    with ThreadPoolExecutor(max_workers=2) as pool:
        responses = list(pool.map(lambda _: register(), range(2)))

    assert sorted(response.status_code for response in responses) in ([201, 400], [201, 403])
    with sessions() as db:
        assert db.query(User).filter(User.email == email).count() == 1
        assert db.query(RegistrationInviteUse).count() == 1


def test_google_existing_identity_cannot_become_another_users_account(api, monkeypatch):
    client, sessions = api
    email = "owner-google@example.com"
    invite_code = secrets.token_urlsafe(32)
    _configure_invite(monkeypatch, email, invite_code)
    state, proof = _start_google_login(client)
    claims = _claims(email, "owner-google-subject")
    owner_response = _complete_google_login(client, state, proof, claims, invite_code)
    assert owner_response.status_code == 200, owner_response.text
    owner_id = owner_response.json()["user"]["id"]

    with sessions() as db:
        other_user = User(
            email="other-beta-user@example.com",
            hashed_password="not-a-login-password",
            is_active=True,
            is_verified=True,
        )
        db.add(other_user)
        db.commit()
        other_user_id = other_user.id

    next_state, next_proof = _start_google_login(client)
    response = _complete_google_login(client, next_state, next_proof, claims)

    assert response.status_code == 200
    assert response.json()["user"]["id"] == owner_id
    assert response.json()["user"]["id"] != other_user_id
    with sessions() as db:
        identity = db.query(GoogleIdentity).filter(
            GoogleIdentity.provider_subject == "owner-google-subject"
        ).one()
        assert identity.user_id == owner_id


@pytest.mark.parametrize("environment", ["production", "beta", "private-beta"])
def test_production_docs_disabled_and_development_docs_available(monkeypatch, environment):
    monkeypatch.setattr(settings, "FRONTEND_URL", "https://beta.example.test")
    monkeypatch.setattr(settings, "EXTRA_CORS_ORIGINS", "https://beta.example.test")
    monkeypatch.setattr(settings, "ENVIRONMENT", environment)
    if environment == "production":
        monkeypatch.setattr(settings, "AI_PROVIDER", "disabled")
    if environment in {"beta", "private-beta"}:
        monkeypatch.setattr(
            settings,
            "BETA_ALLOWED_EMAILS",
            "one@beta.test,two@beta.test,three@beta.test",
        )
        monkeypatch.setattr(settings, "REGISTRATION_INVITES_JSON", "[]")
        monkeypatch.setattr(settings, "AI_PROVIDER", "ollama")
        monkeypatch.setattr(settings, "OLLAMA_BASE_URL", "https://ollama.beta.test")
        monkeypatch.setattr(settings, "OLLAMA_API_KEY", "test-only-key")
        monkeypatch.setattr(settings, "BETA_OPERATOR_NAME", "Test Beta Operator")
        monkeypatch.setattr(settings, "BETA_SUBPROCESSORS", "Test providers")
        monkeypatch.setattr(settings, "BACKEND_REGION", "Test region")
        monkeypatch.setattr(settings, "BETA_DATABASE_PROVIDER", "Test PostgreSQL")
        monkeypatch.setattr(settings, "BETA_DATABASE_REGION", "Test region")
    production_app = create_app()
    with TestClient(production_app) as client:
        assert client.get("/docs").status_code == 404
        assert client.get("/redoc").status_code == 404
        assert client.get("/openapi.json").status_code == 404

    monkeypatch.setattr(settings, "ENVIRONMENT", "development")
    development_app = create_app()
    with TestClient(development_app) as client:
        assert client.get("/docs").status_code == 200
        assert client.get("/redoc").status_code == 200
        assert client.get("/openapi.json").status_code == 200


def test_beta_cors_requires_configured_https_origins(monkeypatch):
    monkeypatch.setattr(settings, "ENVIRONMENT", "beta")
    monkeypatch.setattr(settings, "FRONTEND_URL", "https://beta.example.test")
    monkeypatch.setattr(
        settings,
        "EXTRA_CORS_ORIGINS",
        "https://beta.example.test,http://localhost:5173",
    )

    with pytest.raises(RuntimeError, match="Production CORS origins must be HTTPS"):
        settings.BACKEND_CORS_ORIGINS


def test_health_response_exposes_only_status(api):
    client, _ = api

    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "healthy"}


def test_readiness_endpoint_checks_database(api):
    client, _ = api

    response = client.get("/ready")

    assert response.status_code == 200
    assert response.json() == {"status": "healthy"}


def test_forwarded_ip_is_ignored_unless_proxy_peer_is_trusted(monkeypatch):
    scope = {
        "type": "http",
        "method": "GET",
        "path": "/",
        "headers": [(b"x-forwarded-for", b"198.51.100.10")],
        "client": ("203.0.113.20", 50000),
        "server": ("localhost", 8000),
    }
    request = Request(scope)
    monkeypatch.setattr(settings, "TRUSTED_PROXY_IPS", "")
    assert get_client_ip(request) == "203.0.113.20"

    scope["client"] = ("10.1.2.3", 50000)
    request = Request(scope)
    monkeypatch.setattr(settings, "TRUSTED_PROXY_IPS", "10.0.0.0/8")
    assert get_client_ip(request) == "198.51.100.10"


@pytest.mark.parametrize(
    ("limiter", "method", "path", "payload"),
    [
        (register_rate_limiter, "post", "/api/auth/register", _register_payload("rate@example.com")),
        (login_rate_limiter, "post", "/api/auth/login", {"email": "rate@example.com", "password": "wrong"}),
        (forgot_password_rate_limiter, "post", "/api/auth/forgot-password", {"email": "rate@example.com"}),
        (
            google_start_rate_limiter,
            "post",
            "/api/google/login-url",
            {"browser_nonce": "a" * 43, "code_challenge": "b" * 43},
        ),
        (
            google_completion_rate_limiter,
            "post",
            "/api/auth/google-login/complete",
            {"state": "a" * 43, "browser_nonce": "b" * 43, "code_verifier": "c" * 43},
        ),
        (google_callback_rate_limiter, "get", "/api/google/callback", {}),
    ],
)
def test_auth_endpoint_rate_limits_return_429(api, limiter, method, path, payload, monkeypatch):
    client, _ = api
    monkeypatch.setattr(limiter, "requests_limit", 1)
    limiter.history.clear()

    request = getattr(client, method)
    request(path, json=payload) if method == "post" else request(path)
    response = request(path, json=payload) if method == "post" else request(path)

    assert response.status_code == 429
    assert "Retry-After" in response.headers


def test_password_reset_hashes_token_and_consumes_it_once(api, monkeypatch):
    client, sessions = api
    email = "reset-token@example.com"
    invite_code = secrets.token_urlsafe(32)
    _configure_invite(monkeypatch, email, invite_code)
    registered = client.post("/api/auth/register", json=_register_payload(email, invite_code))
    assert registered.status_code == 201
    monkeypatch.setattr(settings, "PASSWORD_RESET_TEST_MODE", True)

    response = client.post("/api/auth/forgot-password", json={"email": email})

    assert response.status_code == 200
    raw_token = response.json()["reset_token"]
    with sessions() as db:
        user = db.query(User).filter(User.email == email).one()
        assert user.reset_password_token != raw_token
        assert user.reset_password_token == hash_token(raw_token)

    reset_payload = {
        "token": raw_token,
        "new_password": "NewSecurePassword123!",
        "confirm_password": "NewSecurePassword123!",
    }
    assert client.post("/api/auth/reset-password", json=reset_payload).status_code == 200
    assert client.post("/api/auth/reset-password", json=reset_payload).status_code == 400

    expired_token = secrets.token_urlsafe(32)
    with sessions() as db:
        user = db.query(User).filter(User.email == email).one()
        user.reset_password_token = hash_token(expired_token)
        user.reset_password_token_expires_at = datetime.now(timezone.utc) - timedelta(seconds=1)
        db.commit()
    expired_payload = dict(reset_payload, token=expired_token)
    assert client.post("/api/auth/reset-password", json=expired_payload).status_code == 400


def test_production_password_reset_does_not_create_or_return_token(api, monkeypatch):
    client, sessions = api
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    monkeypatch.setattr(settings, "PASSWORD_RESET_TEST_MODE", True)

    response = client.post(
        "/api/auth/forgot-password",
        json={"email": "unknown-reset@example.com"},
    )

    assert response.status_code == 200
    assert "reset_token" not in response.json()
    assert response.json()["message"] == (
        "Password recovery is currently unavailable. Please contact support."
    )
    assert client.post(
        "/api/auth/reset-password",
        json={
            "token": secrets.token_urlsafe(32),
            "new_password": "NewSecurePassword123!",
        },
    ).status_code == 404
    with sessions() as db:
        assert db.query(User).filter(User.reset_password_token.isnot(None)).count() == 0


def test_security_response_headers_present(api):
    client, _ = api
    response = client.get("/health")
    assert response.status_code == 200
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["x-frame-options"] == "DENY"
    assert response.headers["referrer-policy"] == "strict-origin-when-cross-origin"
    assert response.headers["permissions-policy"] == "camera=(), microphone=(self), geolocation=()"


def test_draft_and_persona_controllers_use_trusted_proxy_ip(monkeypatch):
    from app.controllers import draft_controller, persona_controller

    monkeypatch.setattr(settings, "TRUSTED_PROXY_IPS", "")
    scope = {
        "type": "http",
        "client": ("198.51.100.25", 12345),
        "headers": [(b"x-forwarded-for", b"203.0.113.9")],
    }
    request = Request(scope)
    assert draft_controller.get_client_ip(request) == "198.51.100.25"
    assert persona_controller.get_client_ip(request) == "198.51.100.25"


def test_refresh_endpoint_rate_limited(api, monkeypatch):
    from app.core.rate_limiter import refresh_rate_limiter

    client, _ = api
    monkeypatch.setattr(refresh_rate_limiter, "requests_limit", 1)
    refresh_rate_limiter.history.clear()

    first = client.post("/api/auth/refresh", json={"refresh_token": "invalid"})
    second = client.post("/api/auth/refresh", json={"refresh_token": "invalid"})

    assert first.status_code == 401
    assert second.status_code == 429
    assert "Retry-After" in second.headers


def test_manage_beta_invites_builds_unique_email_bound_hashes():
    from scripts.manage_beta_invites import build_beta_invites

    emails = [" Tester1@Gmail.com ", "tester2@gmail.com", "tester3@gmail.com"]
    env_records, tester_rows = build_beta_invites(emails, days=7)

    assert len(env_records) == 3
    assert len(tester_rows) == 3
    assert [r["email"] for r in env_records] == [
        "tester1@gmail.com",
        "tester2@gmail.com",
        "tester3@gmail.com",
    ]
    for record, row in zip(env_records, tester_rows):
        assert len(row["invite_code"]) >= 32
        assert record["code_hash"] == hashlib.sha256(row["invite_code"].encode("utf-8")).hexdigest()
        assert record["email"] == row["email"]
