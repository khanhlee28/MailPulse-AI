import hashlib
import json
import secrets
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import settings
from app.core.rate_limiter import register_rate_limiter
from app.db.base import Base
from app.db.session import get_db
import app.models
from app.main import app
from app.models.user import User


@pytest.fixture
def registration_api(tmp_path):
    register_rate_limiter.history.clear()
    engine = create_engine(f"sqlite:///{tmp_path / 'registration.sqlite'}")
    Base.metadata.create_all(bind=engine)
    test_sessions = sessionmaker(bind=engine, autoflush=False, autocommit=False)

    def override_get_db():
        db = test_sessions()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as client:
        yield client, test_sessions
    app.dependency_overrides.pop(get_db, None)
    engine.dispose()


def _configure_invite(monkeypatch, email, code, expires_at):
    invite = {
        "email": email,
        "code_hash": hashlib.sha256(code.encode("utf-8")).hexdigest(),
        "expires_at": expires_at.isoformat(),
    }
    monkeypatch.setattr(settings, "REGISTRATION_INVITES_JSON", json.dumps([invite]))


def _registration_payload(email, invite_code=None):
    payload = {
        "email": email,
        "password": "SecurePassword123!",
        "confirm_password": "SecurePassword123!",
        "full_name": "Private Beta Tester",
    }
    if invite_code is not None:
        payload["invite_code"] = invite_code
    return payload


def test_registration_rejects_missing_invite(registration_api, monkeypatch):
    client, _ = registration_api
    monkeypatch.setattr(settings, "REGISTRATION_INVITES_JSON", "[]")

    response = client.post(
        "/api/auth/register",
        json=_registration_payload("missing@example.com"),
    )

    assert response.status_code == 403
    assert "invitation code" in response.json()["detail"].lower()


def test_registration_rejects_wrong_invite(registration_api, monkeypatch):
    client, _ = registration_api
    email = "wrong-invite@example.com"
    valid_code = secrets.token_urlsafe(32)
    _configure_invite(
        monkeypatch,
        email,
        valid_code,
        datetime.now(timezone.utc) + timedelta(hours=1),
    )

    response = client.post(
        "/api/auth/register",
        json=_registration_payload(email, secrets.token_urlsafe(32)),
    )

    assert response.status_code == 403


def test_registration_rejects_expired_invite(registration_api, monkeypatch):
    client, _ = registration_api
    email = "expired@example.com"
    code = secrets.token_urlsafe(32)
    _configure_invite(
        monkeypatch,
        email,
        code,
        datetime.now(timezone.utc) - timedelta(seconds=1),
    )

    response = client.post(
        "/api/auth/register",
        json=_registration_payload(email, code),
    )

    assert response.status_code == 403


def test_registration_rejects_invite_bound_to_another_email(registration_api, monkeypatch):
    client, _ = registration_api
    code = secrets.token_urlsafe(32)
    _configure_invite(
        monkeypatch,
        "invited@example.com",
        code,
        datetime.now(timezone.utc) + timedelta(hours=1),
    )

    response = client.post(
        "/api/auth/register",
        json=_registration_payload("different@example.com", code),
    )

    assert response.status_code == 403


def test_invite_cannot_create_a_second_account(registration_api, monkeypatch):
    client, sessions = registration_api
    email = "single-use@example.com"
    code = secrets.token_urlsafe(32)
    _configure_invite(
        monkeypatch,
        email,
        code,
        datetime.now(timezone.utc) + timedelta(hours=1),
    )
    payload = _registration_payload(email, code)

    first_response = client.post("/api/auth/register", json=payload)
    replay_response = client.post("/api/auth/register", json=payload)

    assert first_response.status_code == 201
    assert replay_response.status_code == 403
    with sessions() as db:
        user = db.query(User).filter(User.email == email).one()
        db.delete(user)
        db.commit()

    replay_after_account_deletion = client.post("/api/auth/register", json=payload)

    assert replay_after_account_deletion.status_code == 403
    with sessions() as db:
        assert db.query(User).filter(User.email == email).count() == 0
