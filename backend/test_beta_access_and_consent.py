import hashlib
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import settings
from app.core.security import create_access_token, hash_password
from app.db.base import Base
from app.db.session import get_db
import app.models
from app.main import app
from app.models.analysis import Deadline, EmailAnalysis, ExtractedAction
from app.models.beta import BetaConsent, BetaFeedback
from app.models.connected_account import ConnectedAccount
from app.models.email import (
    EmailAttachment,
    EmailDraft,
    EmailLabel,
    EmailMessage,
    EmailMessageLabel,
    EmailThread,
)
from app.models.persona import Persona
from app.models.security import AuditLog, GoogleIdentity, OAuthTransaction, RefreshToken
from app.models.sync import SyncState
from app.models.user import User
from app.services.connected_account_service import ConnectedAccountService
from fastapi import HTTPException


@pytest.fixture
def beta_api(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "ENVIRONMENT", "beta")
    monkeypatch.setattr(
        settings,
        "BETA_ALLOWED_EMAILS",
        "tester@beta.test,second@beta.test,third@beta.test",
    )
    monkeypatch.setattr(settings, "REGISTRATION_INVITES_JSON", "[]")
    monkeypatch.setattr(settings, "AI_PROVIDER", "ollama")
    monkeypatch.setattr(settings, "OLLAMA_BASE_URL", "https://ollama.internal:11434")
    monkeypatch.setattr(settings, "OLLAMA_API_KEY", "test-only-key")
    monkeypatch.setattr(settings, "BETA_OPERATOR_NAME", "MailPulse Beta Team")
    monkeypatch.setattr(settings, "BETA_DATABASE_PROVIDER", "Test PostgreSQL")
    monkeypatch.setattr(settings, "BETA_DATABASE_REGION", "Test region")
    monkeypatch.setattr(settings, "BACKEND_REGION", "Test backend region")
    monkeypatch.setattr(settings, "BETA_SUBPROCESSORS", "Google OAuth,Private Ollama")
    monkeypatch.setattr(settings, "BETA_RETENTION_DAYS", 30)

    engine = create_engine(f"sqlite:///{tmp_path / 'beta.sqlite'}")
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


def _create_user(db, email):
    user = User(
        email=email,
        hashed_password=hash_password("PrivateBetaPassword123!"),
        full_name="Beta Tester",
        is_active=True,
    )
    db.add(user)
    db.flush()
    return user


def _auth_header(user_id):
    return {"Authorization": f"Bearer {create_access_token(user_id)}"}


def _create_account(db, user_id, email):
    account = ConnectedAccount(
        user_id=user_id,
        email_address=email,
        provider="google",
        provider_account_id=f"google-{user_id}-{email}",
        encrypted_access_token="",
        encrypted_refresh_token=None,
        is_default=True,
    )
    db.add(account)
    db.flush()
    db.add(SyncState(connected_account_id=account.id, sync_status="idle", synced_messages_count=0))
    db.flush()
    return account


def test_allowlist_blocks_login_and_authenticated_requests(beta_api):
    client, sessions = beta_api
    with sessions() as db:
        outsider = _create_user(db, "outsider@example.com")
        db.commit()
        outsider_id = outsider.id

    login_response = client.post(
        "/api/auth/login",
        json={"email": "outsider@example.com", "password": "PrivateBetaPassword123!"},
    )
    assert login_response.status_code == 403
    assert login_response.json()["detail"] == "Tài khoản chưa được cấp quyền tham gia Private Beta"

    status_response = client.get(
        "/api/beta/consent-status",
        headers=_auth_header(outsider_id),
    )
    assert status_response.status_code == 403


def test_consent_gates_sync_and_ai_until_persisted(beta_api):
    client, sessions = beta_api
    with sessions() as db:
        user = _create_user(db, "tester@beta.test")
        db.commit()
        user_id = user.id
    headers = _auth_header(user_id)

    status_response = client.get("/api/beta/consent-status", headers=headers)
    assert status_response.status_code == 200
    assert status_response.json()["has_consent"] is False
    assert status_response.json()["policy_version"] == "beta-v1.1"

    sync_blocked = client.post("/api/connected-accounts/999/sync/initial", headers=headers)
    ai_blocked = client.post(
        "/api/emails/999/analyze",
        headers=headers,
        json={},
    )
    assert sync_blocked.status_code == 403
    assert ai_blocked.status_code == 403

    accepted = client.post(
        "/api/beta/consent",
        headers=headers,
        json={"accepted": True},
    )
    assert accepted.status_code == 200
    assert accepted.json()["has_consent"] is True
    assert accepted.json()["disclosure"]["ai_provider"] == "ollama"
    with sessions() as db:
        consent = db.query(BetaConsent).filter_by(user_id=user_id).one()
        assert consent.policy_version == "beta-v1.1"
        assert consent.accepted_at is not None

    status_after = client.get("/api/beta/consent-status", headers=headers)
    assert status_after.json()["has_consent"] is True
    assert status_after.json()["ai_processing_enabled"] is False
    sync_after = client.post("/api/connected-accounts/999/sync/initial", headers=headers)
    ai_still_blocked = client.post("/api/emails/999/analyze", headers=headers, json={})
    assert sync_after.status_code == 404
    assert ai_still_blocked.status_code == 403
    assert ai_still_blocked.json()["detail"]["code"] == "AI_OPT_IN_REQUIRED"

    opt_in = client.put(
        "/api/beta/ai-processing-consent",
        headers=headers,
        json={"enabled": True, "policy_version": "v1.1"},
    )
    assert opt_in.status_code == 200
    assert opt_in.json()["enabled"] is True
    assert opt_in.json()["action"] == "OPT_IN"

    ai_after_opt_in = client.post("/api/emails/999/analyze", headers=headers, json={})
    assert ai_after_opt_in.status_code == 404


def test_quick_login_is_disabled_in_beta(beta_api):
    client, _ = beta_api
    response = client.post("/api/auth/quick-login", json={})
    assert response.status_code == 404


def test_google_identity_cannot_be_linked_to_another_user(beta_api):
    _, sessions = beta_api
    with sessions() as db:
        owner = _create_user(db, "tester@beta.test")
        other = _create_user(db, "second@beta.test")
        db.add(
            ConnectedAccount(
                user_id=owner.id,
                email_address="owner@gmail.com",
                provider="google",
                provider_account_id="google-owned-subject",
                encrypted_access_token="",
                is_default=True,
            )
        )
        db.commit()

        with pytest.raises(HTTPException) as exc_info:
            ConnectedAccountService(db).connect_google_identity(
                user_id=other.id,
                provider_subject="google-owned-subject",
                email="owner@gmail.com",
                account_name="Owner",
                access_token="unused",
                refresh_token=None,
                expires_in=3600,
                scopes="",
            )
        assert exc_info.value.status_code == 409


def test_email_api_only_returns_current_users_messages(beta_api):
    client, sessions = beta_api
    with sessions() as db:
        user_a = _create_user(db, "tester@beta.test")
        user_b = _create_user(db, "second@beta.test")
        account_a = _create_account(db, user_a.id, "a@gmail.com")
        account_b = _create_account(db, user_b.id, "b@gmail.com")
        db.add_all(
            [
                EmailMessage(
                    connected_account_id=account_a.id,
                    gmail_message_id="message-a",
                    sender="a@example.com",
                    subject="A private message",
                ),
                EmailMessage(
                    connected_account_id=account_b.id,
                    gmail_message_id="message-b",
                    sender="b@example.com",
                    subject="B private message",
                ),
            ]
        )
        db.commit()
        user_a_id = user_a.id

    response = client.get("/api/emails", headers=_auth_header(user_a_id))
    assert response.status_code == 200
    assert [item["subject"] for item in response.json()["items"]] == ["A private message"]


def test_user_data_cleanup_deletes_all_owned_beta_records(beta_api):
    client, sessions = beta_api
    with sessions() as db:
        user = _create_user(db, "tester@beta.test")
        other = _create_user(db, "second@beta.test")
        account = _create_account(db, user.id, "cleanup@gmail.com")
        persona = Persona(user_id=user.id, name="Test persona", tone="professional")
        db.add(persona)
        db.flush()
        thread = EmailThread(
            connected_account_id=account.id,
            gmail_thread_id="cleanup-thread",
            subject="Cleanup test",
        )
        db.add(thread)
        db.flush()
        message = EmailMessage(
            connected_account_id=account.id,
            thread_id=thread.id,
            gmail_message_id="cleanup-message",
            sender="sender@example.com",
            subject="Cleanup test",
        )
        db.add(message)
        db.flush()
        analysis = EmailAnalysis(
            email_message_id=message.id,
            primary_category="TASK",
            analysis_status="completed",
        )
        label = EmailLabel(
            connected_account_id=account.id,
            gmail_label_id="cleanup-label",
            name="Cleanup",
        )
        db.add_all([analysis, label])
        db.flush()
        action = ExtractedAction(
            email_message_id=message.id,
            analysis_id=analysis.id,
            title="Cleanup action",
        )
        attachment = EmailAttachment(
            message_id=message.id,
            filename="test.txt",
        )
        draft = EmailDraft(
            connected_account_id=account.id,
            persona_id=persona.id,
            subject="Cleanup draft",
        )
        db.add_all([action, attachment, draft])
        db.flush()
        db.add_all(
            [
                Deadline(
                    email_message_id=message.id,
                    action_id=action.id,
                    raw_deadline_text="tomorrow",
                ),
                EmailMessageLabel(message_id=message.id, label_id=label.id),
                GoogleIdentity(
                    user_id=user.id,
                    provider_subject="cleanup-subject",
                    email="cleanup@gmail.com",
                ),
                OAuthTransaction(
                    state_hash=hashlib.sha256(b"cleanup-state").hexdigest(),
                    flow_type="connect",
                    user_id=user.id,
                    connected_account_id=account.id,
                    browser_nonce_hash=hashlib.sha256(b"browser").hexdigest(),
                    oidc_nonce_hash=hashlib.sha256(b"oidc").hexdigest(),
                    code_challenge="challenge",
                    expires_at=datetime.now(timezone.utc) + timedelta(minutes=10),
                ),
                RefreshToken(
                    user_id=user.id,
                    token=hashlib.sha256(b"refresh").hexdigest(),
                    expires_at=datetime.now(timezone.utc) + timedelta(days=1),
                ),
                BetaConsent(user_id=user.id, policy_version="beta-v1.1"),
                BetaFeedback(user_id=user.id, message="Delete this feedback"),
                AuditLog(user_id=user.id, action="TEST_CLEANUP"),
            ]
        )
        db.commit()
        user_id = user.id
        other_id = other.id

    response = client.delete("/api/beta/my-data", headers=_auth_header(user_id))
    assert response.status_code == 200
    assert response.json()["google_revocation_failures"] == 0

    with sessions() as db:
        assert db.query(User).filter_by(id=user_id).count() == 0
        assert db.query(ConnectedAccount).filter_by(user_id=user_id).count() == 0
        assert db.query(EmailMessage).filter_by(gmail_message_id="cleanup-message").count() == 0
        assert db.query(EmailThread).filter_by(gmail_thread_id="cleanup-thread").count() == 0
        assert db.query(EmailAnalysis).count() == 0
        assert db.query(ExtractedAction).count() == 0
        assert db.query(Deadline).count() == 0
        assert db.query(EmailAttachment).count() == 0
        assert db.query(EmailMessageLabel).count() == 0
        assert db.query(EmailLabel).count() == 0
        assert db.query(EmailDraft).count() == 0
        assert db.query(Persona).filter_by(user_id=user_id).count() == 0
        assert db.query(SyncState).count() == 0
        assert db.query(RefreshToken).filter_by(user_id=user_id).count() == 0
        assert db.query(GoogleIdentity).filter_by(user_id=user_id).count() == 0
        assert db.query(OAuthTransaction).filter_by(user_id=user_id).count() == 0
        assert db.query(BetaConsent).filter_by(user_id=user_id).count() == 0
        assert db.query(BetaFeedback).filter_by(user_id=user_id).count() == 0
        assert db.query(AuditLog).filter_by(user_id=user_id).count() == 0
        assert db.query(User).filter_by(id=other_id).count() == 1
