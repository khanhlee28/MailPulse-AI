"""Regression coverage for public signup, identity boundaries and revoked sessions."""
import re
from datetime import datetime, timedelta, timezone
from unittest.mock import Mock
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

import pytest
from fastapi import HTTPException

from test_private_beta_security import api
from app.core.config import settings
from app.core.rate_limiter import verify_email_rate_limiter, resend_email_rate_limiter
from app.models.user import User
from app.services.transactional_mail_service import TransactionalMailService
from app.services.oauth_flow_service import OAuthFlowService
from app.repositories.refresh_token_repository import RefreshTokenRepository
from app.core.security import create_access_token


@pytest.fixture(params=["resend", "brevo"])
def public_api(api, monkeypatch, request):
    monkeypatch.setattr(settings, "PUBLIC_REGISTRATION_ENABLED", True)
    monkeypatch.setattr(settings, "MAIL_PROVIDER", request.param)
    monkeypatch.setattr(settings, "RESEND_API_KEY", "test-not-a-real-provider-key")
    monkeypatch.setattr(settings, "BREVO_API_KEY", "test-not-a-real-provider-key")
    monkeypatch.setattr(settings, "MAIL_FROM", "MailPulse <mail@example.test>")
    verify_email_rate_limiter.history.clear()
    resend_email_rate_limiter.history.clear()
    mail = Mock()
    monkeypatch.setattr(TransactionalMailService, "send", mail)
    client, sessions = api
    return client, sessions, mail


def register(client, email="person@example.test", password="Password-123!", **extra):
    return client.post("/api/auth/register", json={
        "email": email, "password": password, "confirm_password": password,
        "accept_terms": True, **extra,
    })


def code_from(mail):
    return re.search(r"\b[0-9]{6}\b", mail.call_args.kwargs["text"]).group()


def activate(client, mail, email="person@example.test"):
    response = register(client, email)
    assert response.status_code == 201, response.text
    proof = {"email": email, "registration_token": response.json()["registration_token"], "code": code_from(mail)}
    assert client.post("/api/auth/verify-email", json=proof).status_code == 200
    login = client.post("/api/auth/login", json={"email": email, "password": "Password-123!"})
    assert login.status_code == 200, login.text
    return login.json(), proof


def test_registration_has_no_session_until_email_verified_and_code_is_single_use(public_api):
    client, sessions, mail = public_api
    response = register(client)
    assert response.status_code == 201, response.text
    assert "access_token" not in response.json() and "code" not in response.json()
    code = code_from(mail)
    proof = {"email": "person@example.test", "registration_token": response.json()["registration_token"], "code": code}
    with sessions() as db:
        user = db.query(User).one()
        assert not user.is_verified
        pending_access = create_access_token(user.id)
        assert user.verification_code_hash != code
        assert user.verification_registration_hash != proof["registration_token"]
    assert client.get("/api/users/me", headers={"Authorization": f"Bearer {pending_access}"}).status_code == 403
    assert client.post("/api/auth/login", json={"email": proof["email"], "password": "Password-123!"}).status_code == 403
    assert client.post("/api/auth/verify-email", json=proof).status_code == 200
    assert client.post("/api/auth/verify-email", json=proof).status_code == 400
    assert client.post("/api/auth/login", json={"email": proof["email"], "password": "Password-123!"}).status_code == 200


def test_terms_and_mail_configuration_required(public_api, monkeypatch):
    client, sessions, mail = public_api
    assert register(client, accept_terms=False).status_code == 400
    key_name = "BREVO_API_KEY" if settings.MAIL_PROVIDER == "brevo" else "RESEND_API_KEY"
    monkeypatch.setattr(settings, key_name, "")
    assert register(client).status_code == 503
    with sessions() as db:
        assert db.query(User).count() == 0
    mail.assert_not_called()


def test_wrong_browser_proof_cannot_activate_or_burn_attempts(public_api):
    client, sessions, mail = public_api
    pending = register(client).json()
    proof = {"email": "person@example.test", "registration_token": "x" * 43, "code": code_from(mail)}
    assert client.post("/api/auth/verify-email", json=proof).status_code == 400
    with sessions() as db:
        assert db.query(User).one().verification_attempts == 0
    proof["registration_token"] = pending["registration_token"]
    assert client.post("/api/auth/verify-email", json=proof).status_code == 200


def test_wrong_codes_lock_after_five_and_resend_is_throttled(public_api):
    client, sessions, mail = public_api
    pending = register(client).json()
    correct = code_from(mail)
    proof = {"email": "person@example.test", "registration_token": pending["registration_token"]}
    wrong = "000000" if correct != "000000" else "999999"
    for _ in range(5):
        assert client.post("/api/auth/verify-email", json={**proof, "code": wrong}).status_code == 400
    assert client.post("/api/auth/verify-email", json={**proof, "code": correct}).status_code == 429
    assert client.post("/api/auth/resend-verification", json=proof).status_code == 429
    with sessions() as db:
        db.query(User).one().verification_sent_at = datetime.now(timezone.utc) - timedelta(minutes=2)
        db.commit()
    assert client.post("/api/auth/resend-verification", json=proof).status_code == 200
    assert client.post("/api/auth/verify-email", json={**proof, "code": code_from(mail)}).status_code == 200


def test_expired_code_does_not_activate(public_api):
    client, sessions, mail = public_api
    pending = register(client).json()
    with sessions() as db:
        db.query(User).one().verification_expires_at = datetime.now(timezone.utc) - timedelta(seconds=1)
        db.commit()
    proof = {"email": "person@example.test", "registration_token": pending["registration_token"], "code": code_from(mail)}
    assert client.post("/api/auth/verify-email", json=proof).status_code == 400


def test_reregister_replaces_pending_password_and_invalidates_previous_proof(public_api):
    client, sessions, mail = public_api
    attacker = register(client, password="Attacker-password-123!").json()
    old_code = code_from(mail)
    with sessions() as db:
        db.query(User).one().verification_sent_at = datetime.now(timezone.utc) - timedelta(minutes=2)
        db.commit()
    victim = register(client).json()
    new_code = code_from(mail)
    old_proof = {"email": "person@example.test", "registration_token": attacker["registration_token"], "code": old_code}
    assert client.post("/api/auth/verify-email", json=old_proof).status_code == 400
    assert client.post("/api/auth/verify-email", json={**old_proof, "registration_token": victim["registration_token"], "code": new_code}).status_code == 200
    assert client.post("/api/auth/login", json={"email": "person@example.test", "password": "Attacker-password-123!"}).status_code == 401
    assert client.post("/api/auth/login", json={"email": "person@example.test", "password": "Password-123!"}).status_code == 200


def test_mail_failure_does_not_commit_pending_user(public_api):
    client, sessions, mail = public_api
    mail.side_effect = HTTPException(503, "Delivery failed")
    assert register(client).status_code == 503
    with sessions() as db:
        assert db.query(User).count() == 0


def test_password_change_revokes_access_and_refresh_tokens(public_api):
    client, _, mail = public_api
    tokens, _ = activate(client, mail)
    auth = {"Authorization": f"Bearer {tokens['access_token']}"}
    assert client.post("/api/auth/change-password", headers=auth, json={"current_password": "Password-123!", "new_password": "New-password-456!"}).status_code == 200
    assert client.get("/api/users/me", headers=auth).status_code == 401
    assert client.post("/api/auth/refresh", json={"refresh_token": tokens["refresh_token"]}).status_code == 401
    assert client.post("/api/auth/login", json={"email": "person@example.test", "password": "New-password-456!"}).status_code == 200


def test_google_will_not_merge_password_account_by_email(public_api):
    client, sessions, mail = public_api
    activate(client, mail)
    with sessions() as db:
        with pytest.raises(HTTPException) as denied:
            OAuthFlowService(db)._resolve_login_user({"sub": "new-subject", "email": "person@example.test", "email_verified": True})
        assert denied.value.status_code == 409
    with sessions() as db:
        new = OAuthFlowService(db)._resolve_login_user({"sub": "new-subject", "email": "new@example.test", "email_verified": True}, accept_terms=True)
        assert new.is_verified


def test_reset_email_has_fragment_token_and_revokes_all_sessions(public_api):
    client, _, mail = public_api
    tokens, _ = activate(client, mail)
    result = client.post("/api/auth/forgot-password", json={"email": "person@example.test"})
    assert result.status_code == 200 and "reset_token" not in result.json()
    text = mail.call_args.kwargs["text"]
    token = re.search(r"#token=([A-Za-z0-9_-]+)", text).group(1)
    payload = {"token": token, "new_password": "Reset-password-456!"}
    assert client.post("/api/auth/reset-password", json=payload).status_code == 200
    assert client.post("/api/auth/reset-password", json=payload).status_code == 400
    assert client.get("/api/users/me", headers={"Authorization": f"Bearer {tokens['access_token']}"}).status_code == 401
    assert client.post("/api/auth/refresh", json={"refresh_token": tokens["refresh_token"]}).status_code == 401


def test_password_byte_limit_returns_validation_error(public_api):
    client, _, mail = public_api
    assert register(client, password="é" * 40).status_code == 422
    mail.assert_not_called()


def test_concurrent_refresh_only_one_request_can_consume_token(public_api, monkeypatch):
    client, _, mail = public_api
    tokens, _ = activate(client, mail)
    barrier = Barrier(2)
    original = RefreshTokenRepository.get_by_token

    def synchronized_read(repo, token_hash):
        record = original(repo, token_hash)
        barrier.wait(timeout=10)
        return record

    monkeypatch.setattr(RefreshTokenRepository, "get_by_token", synchronized_read)
    def refresh(_):
        return client.post("/api/auth/refresh", json={"refresh_token": tokens["refresh_token"]}).status_code
    with ThreadPoolExecutor(max_workers=2) as executor:
        assert sorted(executor.map(refresh, range(2))) == [200, 401]


def test_existing_verified_email_gets_uniform_pending_response_without_mail(public_api):
    client, _, mail = public_api
    activate(client, mail)
    mail.reset_mock()
    result = register(client)
    assert result.status_code == 201
    assert result.json()["verification_required"]
    assert "access_token" not in result.json()
    mail.assert_not_called()
