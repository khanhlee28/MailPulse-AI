import base64
import hashlib
import logging
import secrets
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from urllib.parse import parse_qs, urlparse
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import sessionmaker
from sqlalchemy.engine import URL

from app.core.config import settings
from app.core.rate_limiter import (
    forgot_password_rate_limiter,
    google_callback_rate_limiter,
    google_completion_rate_limiter,
    google_start_rate_limiter,
    login_rate_limiter,
    register_rate_limiter,
)
from app.core.security import decrypt_token, hash_token
from app.db.base import Base
from app.db.session import get_db
import app.models
from app.main import app as fastapi_app
from app.models.connected_account import ConnectedAccount
from app.models.security import AuditLog, OAuthTransaction, GoogleIdentity
from app.models.user import User
from app.repositories.connected_account_repository import ConnectedAccountRepository
from app.services.connected_account_service import ConnectedAccountService
from app.services.google_oauth_service import GoogleOAuthService
from app.main import OAuthCallbackAccessLogFilter
from migrate_security_package_a import _find_conflicts
from test_support import configure_registration_invite


@pytest.fixture
def api(tmp_path):
    for limiter in (
        forgot_password_rate_limiter,
        google_callback_rate_limiter,
        google_completion_rate_limiter,
        google_start_rate_limiter,
        login_rate_limiter,
        register_rate_limiter,
    ):
        limiter.history.clear()
    database_path = tmp_path / "security-package-a.sqlite"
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
    with TestClient(fastapi_app) as client:
        yield client, test_sessions
    fastapi_app.dependency_overrides.pop(get_db, None)
    test_engine.dispose()


def _proof():
    browser_nonce = secrets.token_urlsafe(32)
    verifier = secrets.token_urlsafe(32)
    challenge = base64.urlsafe_b64encode(
        hashlib.sha256(verifier.encode("ascii")).digest()
    ).rstrip(b"=").decode("ascii")
    return {
        "browser_nonce": browser_nonce,
        "code_verifier": verifier,
        "code_challenge": challenge,
    }


def _register(client, name):
    email = f"{name}-{secrets.token_hex(5)}@example.com"
    invite_code = configure_registration_invite(settings, email)
    response = client.post(
        "/api/auth/register",
        json={
            "email": email,
            "password": "TestPassword123!",
            "confirm_password": "TestPassword123!",
            "full_name": name,
            "invite_code": invite_code,
        },
    )
    assert response.status_code == 201, response.text
    data = response.json()
    return data["user"]["id"], email, {"Authorization": f"Bearer {data['access_token']}"}


def _begin_connect(client, headers, proof=None, reconnect_id=None):
    proof = proof or _proof()
    if reconnect_id:
        response = client.post(
            f"/api/connected-accounts/{reconnect_id}/reconnect",
            headers=headers,
            json={"browser_nonce": proof["browser_nonce"], "code_challenge": proof["code_challenge"]},
        )
    else:
        response = client.post(
            "/api/google/connect",
            headers=headers,
            json={"browser_nonce": proof["browser_nonce"], "code_challenge": proof["code_challenge"]},
        )
    assert response.status_code == 200, response.text
    return response.json()["state"], proof, response.json()["authorization_url"]


def _receive_callback(client, state, code):
    response = client.get(
        "/api/google/callback",
        params={"code": code, "state": state},
        follow_redirects=False,
    )
    assert response.status_code == 302
    return response.headers["location"]


def _token_data(scopes=None):
    return {
        "access_token": "test-google-access-token",
        "refresh_token": "test-google-refresh-token",
        "expires_in": 3600,
        "scope": scopes
        or (
            "openid email profile "
            "https://www.googleapis.com/auth/gmail.readonly "
            "https://www.googleapis.com/auth/gmail.compose"
        ),
        "id_token": "mock-google-id-token",
    }


def test_quick_login_is_fixed_demo_identity_and_disabled_outside_local_dev(api, monkeypatch):
    client, _ = api
    demo_id, demo_email, _ = _register(client, "Demo")
    other_id, other_email, _ = _register(client, "Other")
    monkeypatch.setattr(settings, "ENVIRONMENT", "development")
    monkeypatch.setattr(settings, "DEMO_LOGIN_ENABLED", True)
    monkeypatch.setattr(settings, "DEMO_USER_EMAIL", demo_email)

    response = client.post("/api/auth/quick-login", json={"email": other_email})
    assert response.status_code == 200, response.text
    assert response.json()["user"]["id"] == demo_id
    assert response.json()["user"]["id"] != other_id

    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    assert client.post("/api/auth/quick-login").status_code == 404
    monkeypatch.setattr(settings, "ENVIRONMENT", "development")
    monkeypatch.setattr(settings, "DEMO_LOGIN_ENABLED", False)
    assert client.post("/api/auth/quick-login").status_code == 404


def test_google_id_token_verification_checks_nonce_and_verified_identity(monkeypatch):
    from google.oauth2 import id_token

    nonce = secrets.token_urlsafe(32)
    claims = {
        "iss": "https://accounts.google.com",
        "sub": "verified-subject",
        "email": "verified@gmail.com",
        "email_verified": True,
        "nonce": nonce,
    }
    monkeypatch.setattr(id_token, "verify_oauth2_token", lambda *_args, **_kwargs: claims)
    service = GoogleOAuthService()
    assert service.verify_id_token("mock-id-token", hash_token(nonce)) == claims
    with pytest.raises(ValueError, match="nonce"):
        service.verify_id_token("mock-id-token", hash_token("different-nonce"))


def test_oauth_callback_access_logs_redact_query_parameters():
    record = logging.LogRecord(
        name="uvicorn.access",
        level=logging.INFO,
        pathname=__file__,
        lineno=1,
        msg='%s - "%s %s HTTP/%s" %d',
        args=("127.0.0.1", "GET", "/api/google/callback?code=sensitive&state=secret", "1.1", 302),
        exc_info=None,
    )
    assert OAuthCallbackAccessLogFilter().filter(record)
    assert "sensitive" not in repr(record.args)
    assert "secret" not in repr(record.args)
    assert record.args[2] == "/api/google/callback?[redacted]"


def test_identity_migration_preflight_reports_conflicting_rows_without_changing_them():
    legacy_engine = create_engine("sqlite://")
    with legacy_engine.begin() as connection:
        connection.exec_driver_sql(
            "CREATE TABLE connected_accounts ("
            "id INTEGER PRIMARY KEY, provider VARCHAR(50), provider_account_id VARCHAR(100), "
            "user_id INTEGER, is_default BOOLEAN)"
        )
        connection.exec_driver_sql(
            "INSERT INTO connected_accounts (id, provider, provider_account_id, user_id, is_default) "
            "VALUES (1, 'google', 'duplicate-subject', 10, 1), "
            "(2, 'google', 'duplicate-subject', 10, 1)"
        )

    duplicate_subjects, duplicate_defaults = _find_conflicts(legacy_engine)
    assert [sorted(ids) for ids in duplicate_subjects] == [[1, 2]]
    assert [sorted(ids) for ids in duplicate_defaults] == [[1, 2]]
    with legacy_engine.connect() as connection:
        assert connection.exec_driver_sql("SELECT COUNT(*) FROM connected_accounts").scalar_one() == 2
    legacy_engine.dispose()


def test_google_login_requires_original_browser_proof_and_uses_one_time_state(api):
    client, sessions = api
    registered_user_id, registered_email, _ = _register(client, "GoogleLogin")
    # This test exercises a previously bound identity. Email-only linking is
    # deliberately rejected and covered separately by the public auth tests.
    with sessions() as db:
        db.add(GoogleIdentity(user_id=registered_user_id, provider_subject="google-login-subject-1", email=registered_email))
        db.commit()
    proof = _proof()
    start = client.post(
        "/api/google/login-url",
        json={"browser_nonce": proof["browser_nonce"], "code_challenge": proof["code_challenge"]},
    )
    assert start.status_code == 200, start.text
    flow = start.json()
    assert "." not in flow["state"]
    auth_params = parse_qs(urlparse(flow["authorization_url"]).query)
    assert auth_params["state"] == [flow["state"]]
    assert auth_params["code_challenge"] == [proof["code_challenge"]]
    assert auth_params["code_challenge_method"] == ["S256"]
    assert auth_params["nonce"]

    location = _receive_callback(client, flow["state"], "google-login-code")
    assert "google_state=" in location
    assert "google-login-code" not in location
    assert "access_token" not in location
    assert "refresh_token" not in location

    with sessions() as db:
        transaction = db.query(OAuthTransaction).filter(
            OAuthTransaction.state_hash == hash_token(flow["state"])
        ).one()
        assert transaction.status == "callback_received"
        assert transaction.encrypted_authorization_code != "google-login-code"
        assert decrypt_token(transaction.encrypted_authorization_code) == "google-login-code"

    wrong = client.post(
        "/api/auth/google-login/complete",
        json={
            "state": flow["state"],
            "browser_nonce": secrets.token_urlsafe(32),
            "code_verifier": proof["code_verifier"],
        },
    )
    assert wrong.status_code == 403

    claims = {
        "sub": "google-login-subject-1",
        "email": registered_email,
        "email_verified": True,
        "name": "Google Login",
    }
    with patch.object(GoogleOAuthService, "exchange_code", return_value=_token_data()), patch.object(
        GoogleOAuthService, "verify_id_token", return_value=claims
    ):
        completed = client.post(
            "/api/auth/google-login/complete",
            json={
                "state": flow["state"],
                "browser_nonce": proof["browser_nonce"],
                "code_verifier": proof["code_verifier"],
            },
        )
    assert completed.status_code == 200, completed.text
    assert completed.json()["user"]["email"] == claims["email"]
    assert completed.json()["user"]["id"] == registered_user_id

    replay = client.post(
        "/api/auth/google-login/complete",
        json={
            "state": flow["state"],
            "browser_nonce": proof["browser_nonce"],
            "code_verifier": proof["code_verifier"],
        },
    )
    assert replay.status_code in {400, 409}

    invalid_callback = client.get(
        "/api/google/callback",
        params={"code": "replayed-code", "state": flow["state"]},
        follow_redirects=False,
    )
    assert "invalid_or_expired_state" in invalid_callback.headers["location"]


def test_google_login_cannot_create_an_uninvited_account(api):
    client, sessions = api
    proof = _proof()
    start = client.post(
        "/api/google/login-url",
        json={"browser_nonce": proof["browser_nonce"], "code_challenge": proof["code_challenge"]},
    )
    assert start.status_code == 200, start.text
    state = start.json()["state"]
    _receive_callback(client, state, "uninvited-google-code")
    email = f"uninvited-{secrets.token_hex(4)}@example.com"
    claims = {
        "sub": "uninvited-google-subject",
        "email": email,
        "email_verified": True,
        "name": "Uninvited",
    }

    with patch.object(GoogleOAuthService, "exchange_code", return_value=_token_data()), patch.object(
        GoogleOAuthService, "verify_id_token", return_value=claims
    ):
        response = client.post(
            "/api/auth/google-login/complete",
            json={
                "state": state,
                "browser_nonce": proof["browser_nonce"],
                "code_verifier": proof["code_verifier"],
            },
        )

    assert response.status_code == 403
    with sessions() as db:
        assert db.query(User).filter(User.email == email).count() == 0


def test_gmail_connection_is_user_and_browser_bound_and_never_transfers_ownership(api):
    client, sessions = api
    user_a_id, _, headers_a = _register(client, "OwnerA")
    user_b_id, _, headers_b = _register(client, "OwnerB")

    unauthenticated_proof = _proof()
    assert client.post(
        "/api/google/connect",
        json={
            "browser_nonce": unauthenticated_proof["browser_nonce"],
            "code_challenge": unauthenticated_proof["code_challenge"],
        },
    ).status_code == 401
    state_a, proof_a, authorization_url = _begin_connect(client, headers_a)
    auth_params = parse_qs(urlparse(authorization_url).query)
    assert "gmail.readonly" in auth_params["scope"][0]
    assert "gmail.compose" in auth_params["scope"][0]
    location = _receive_callback(client, state_a, "google-connect-code-a")
    assert f"google_state={state_a}" in location
    assert "google-connect-code-a" not in location

    claims = {
        "sub": "shared-google-subject",
        "email": "shared@gmail.com",
        "email_verified": True,
        "name": "Shared Gmail",
    }
    with patch.object(GoogleOAuthService, "exchange_code", return_value=_token_data()), patch.object(
        GoogleOAuthService, "verify_id_token", return_value=claims
    ):
        cross_user = client.post(
            "/api/google/connect/complete",
            headers=headers_b,
            json={
                "state": state_a,
                "browser_nonce": proof_a["browser_nonce"],
                "code_verifier": proof_a["code_verifier"],
            },
        )
        assert cross_user.status_code == 403
        completed = client.post(
            "/api/google/connect/complete",
            headers=headers_a,
            json={
                "state": state_a,
                "browser_nonce": proof_a["browser_nonce"],
                "code_verifier": proof_a["code_verifier"],
            },
        )
    assert completed.status_code == 200, completed.text
    account_id = completed.json()["id"]
    assert completed.json()["user_id"] == user_a_id
    assert completed.json()["is_default"] is True

    state_b, proof_b, _ = _begin_connect(client, headers_b)
    _receive_callback(client, state_b, "google-connect-code-b")
    with patch.object(GoogleOAuthService, "exchange_code", return_value=_token_data()), patch.object(
        GoogleOAuthService, "verify_id_token", return_value=claims
    ):
        conflict = client.post(
            "/api/google/connect/complete",
            headers=headers_b,
            json={
                "state": state_b,
                "browser_nonce": proof_b["browser_nonce"],
                "code_verifier": proof_b["code_verifier"],
            },
        )
    assert conflict.status_code == 409

    login_proof = _proof()
    login_start = client.post(
        "/api/google/login-url",
        json={
            "browser_nonce": login_proof["browser_nonce"],
            "code_challenge": login_proof["code_challenge"],
        },
    )
    assert login_start.status_code == 200
    login_state = login_start.json()["state"]
    _receive_callback(client, login_state, "owner-google-login-code")
    with patch.object(GoogleOAuthService, "exchange_code", return_value=_token_data()), patch.object(
        GoogleOAuthService,
        "verify_id_token",
        return_value={
            "sub": "shared-google-subject",
            "email": "shared@gmail.com",
            "email_verified": True,
            "name": "Shared Gmail",
        },
    ):
        owner_login = client.post(
            "/api/auth/google-login/complete",
            json={
                "state": login_state,
                "browser_nonce": login_proof["browser_nonce"],
                "code_verifier": login_proof["code_verifier"],
            },
        )
    assert owner_login.status_code == 200, owner_login.text
    assert owner_login.json()["user"]["id"] == user_a_id
    assert owner_login.json()["user"]["id"] != user_b_id

    assert client.get("/api/connected-accounts", headers=headers_b).json() == []
    assert client.get(f"/api/connected-accounts/{account_id}", headers=headers_b).status_code == 404
    with sessions() as db:
        account = db.query(ConnectedAccount).filter(ConnectedAccount.id == account_id).one()
        assert account.user_id == user_a_id
        assert db.query(ConnectedAccount).filter(ConnectedAccount.user_id == user_b_id).count() == 0
        audits = db.query(AuditLog).filter(AuditLog.user_id == user_a_id).all()
        for audit in audits:
            assert "shared@gmail.com" not in (audit.details or "")
            assert "test-google-access-token" not in (audit.details or "")
            assert "test-google-refresh-token" not in (audit.details or "")


def test_account_repository_rejects_owner_changes_and_database_enforces_default_invariant(api):
    client, sessions = api
    user_id, _, headers = _register(client, "DefaultOwner")
    state_one, proof_one, _ = _begin_connect(client, headers)
    _receive_callback(client, state_one, "code-one")
    claims_one = {
        "sub": "default-subject-one",
        "email": "one@gmail.com",
        "email_verified": True,
    }
    with patch.object(GoogleOAuthService, "exchange_code", return_value=_token_data()), patch.object(
        GoogleOAuthService, "verify_id_token", return_value=claims_one
    ):
        first = client.post(
            "/api/google/connect/complete",
            headers=headers,
            json={
                "state": state_one,
                "browser_nonce": proof_one["browser_nonce"],
                "code_verifier": proof_one["code_verifier"],
            },
        )
    assert first.status_code == 200

    state_two, proof_two, _ = _begin_connect(client, headers)
    _receive_callback(client, state_two, "code-two")
    claims_two = {
        "sub": "default-subject-two",
        "email": "two@gmail.com",
        "email_verified": True,
    }
    with patch.object(GoogleOAuthService, "exchange_code", return_value=_token_data()), patch.object(
        GoogleOAuthService, "verify_id_token", return_value=claims_two
    ):
        second = client.post(
            "/api/google/connect/complete",
            headers=headers,
            json={
                "state": state_two,
                "browser_nonce": proof_two["browser_nonce"],
                "code_verifier": proof_two["code_verifier"],
            },
        )
    assert second.status_code == 200

    with sessions() as db:
        accounts = db.query(ConnectedAccount).filter(ConnectedAccount.user_id == user_id).all()
        assert sum(account.is_default for account in accounts) == 1
        repository = ConnectedAccountRepository(db)
        with pytest.raises(ValueError, match="cannot be updated"):
            repository.update(accounts[0], {"user_id": user_id + 100})
        assert accounts[0].user_id == user_id

        non_default = next(account for account in accounts if not account.is_default)
        non_default.is_default = True
        db.add(non_default)
        with pytest.raises(IntegrityError):
            db.commit()
        db.rollback()


def test_concurrent_first_account_connections_leave_exactly_one_default(api):
    _, sessions = api
    client, _ = api
    user_id, email, _ = _register(client, "ConcurrentOwner")
    barrier = Barrier(2)

    def create_account(subject, account_email):
        db = sessions()
        try:
            barrier.wait(timeout=5)
            return ConnectedAccountService(db).connect_google_identity(
                user_id=user_id,
                provider_subject=subject,
                email=account_email,
                account_name=None,
                access_token="access",
                refresh_token="refresh",
                expires_in=3600,
                scopes="gmail.readonly gmail.compose",
            ).id
        finally:
            db.close()

    with ThreadPoolExecutor(max_workers=2) as pool:
        futures = [
            pool.submit(create_account, "concurrent-subject-a", f"a-{email}"),
            pool.submit(create_account, "concurrent-subject-b", f"b-{email}"),
        ]
        created_ids = [future.result(timeout=15) for future in futures]

    with sessions() as db:
        accounts = db.query(ConnectedAccount).filter(ConnectedAccount.id.in_(created_ids)).all()
        assert len(accounts) == 2
        assert sum(account.is_default for account in accounts) == 1
