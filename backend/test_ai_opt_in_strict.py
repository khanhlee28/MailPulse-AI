from datetime import datetime, timezone
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import settings
from app.core.rate_limiter import beta_ai_rate_limiter
from app.core.security import create_access_token, encrypt_token, hash_password
from app.db.base import Base
from app.db.session import get_db
import app.models  # noqa: F401
from app.main import app
from app.models.beta import AIProcessingConsentEvent
from app.models.connected_account import ConnectedAccount
from app.models.email import EmailMessage
from app.models.security import AuditLog
from app.models.sync import SyncState
from app.models.user import User
from app.services.gmail_client_service import GmailClientService


@pytest.fixture
def ai_opt_in_api(tmp_path, monkeypatch):
    beta_ai_rate_limiter.history.clear()
    monkeypatch.setattr(settings, "ENVIRONMENT", "beta")
    monkeypatch.setattr(
        settings,
        "BETA_ALLOWED_EMAILS",
        "optin@beta.test,second@beta.test,third@beta.test",
    )
    monkeypatch.setattr(settings, "REGISTRATION_INVITES_JSON", "[]")
    monkeypatch.setattr(settings, "AI_PROVIDER", "ollama")
    monkeypatch.setattr(settings, "OLLAMA_BASE_URL", "https://ollama.internal:11434")
    monkeypatch.setattr(settings, "OLLAMA_API_KEY", "test-only-key")
    monkeypatch.setattr(settings, "BETA_OPERATOR_NAME", "MailPulse Beta Team")
    monkeypatch.setattr(settings, "BETA_DATABASE_PROVIDER", "Neon PostgreSQL")
    monkeypatch.setattr(settings, "BETA_DATABASE_REGION", "Singapore")
    monkeypatch.setattr(settings, "BACKEND_REGION", "Singapore")
    monkeypatch.setattr(settings, "BETA_SUBPROCESSORS", "Google LLC,Render,Neon,Ollama")
    monkeypatch.setattr(settings, "BETA_RETENTION_DAYS", 30)

    engine = create_engine(f"sqlite:///{tmp_path / 'ai-opt-in.sqlite'}")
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


def _seed_user_with_gmail(db):
    user = User(
        email="optin@beta.test",
        hashed_password=hash_password("PrivateBetaPassword123!"),
        full_name="Strict Opt-in Tester",
        is_active=True,
    )
    db.add(user)
    db.flush()

    account = ConnectedAccount(
        user_id=user.id,
        provider="google",
        email_address="optin.gmail@gmail.com",
        provider_account_id="sub-optin-1",
        encrypted_access_token=encrypt_token("access-tok"),
        encrypted_refresh_token=encrypt_token("refresh-tok"),
        scopes="openid email profile https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.compose",
        connection_status="connected",
        is_active=True,
        sync_enabled=True,
        is_default=True,
    )
    db.add(account)
    db.flush()
    db.add(SyncState(connected_account_id=account.id, sync_status="idle", synced_messages_count=0))
    msg = EmailMessage(
        connected_account_id=account.id,
        gmail_message_id="gmail-msg-1",
        sender="sender@example.com",
        recipient="optin.gmail@gmail.com",
        subject="Quarterly report deadline",
        snippet="Please review before Friday 5 PM",
        body_plain="Please review the quarterly report before Friday 5 PM.",
        internal_date=datetime.now(timezone.utc),
    )
    db.add(msg)
    db.commit()
    return user.id, account.id, msg.id


def test_default_off_allows_sync_and_manual_mail_but_blocks_all_ai_without_ollama_call(ai_opt_in_api):
    client, sessions = ai_opt_in_api
    with sessions() as db:
        user_id, account_id, message_id = _seed_user_with_gmail(db)
        user_row = db.query(User).filter_by(id=user_id).one()
        assert user_row.ai_processing_enabled is False

    headers = {"Authorization": f"Bearer {create_access_token(user_id)}"}

    # Accept Beta privacy notice (required for sync in beta, NOT AI opt-in)
    consent_resp = client.post("/api/beta/consent", headers=headers, json={"accepted": True})
    assert consent_resp.status_code == 200
    assert consent_resp.json()["ai_processing_enabled"] is False
    assert consent_resp.json()["ai_policy_version"] == "v1.1"

    # Sync succeeds and MUST NOT invoke Ollama/AI
    with patch.object(GmailClientService, "list_labels", return_value=[]), patch.object(
        GmailClientService, "get_profile", return_value={"historyId": "100"}
    ), patch.object(
        GmailClientService, "list_messages", return_value={"messages": []}
    ), patch("app.services.ai_provider.httpx.Client") as mock_httpx:
        sync_resp = client.post(f"/api/connected-accounts/{account_id}/sync/initial", headers=headers)
        assert sync_resp.status_code == 200, sync_resp.text
        mock_httpx.assert_not_called()

    # Reading emails and manual compose/forward work normally without AI opt-in
    assert client.get("/api/emails", headers=headers).status_code == 200
    assert client.get(f"/api/emails/{message_id}", headers=headers).status_code == 200
    manual_draft = client.post(
        "/api/drafts",
        headers=headers,
        json={
            "connected_account_id": account_id,
            "to_recipients": "peer@example.com",
            "subject": "Manual draft",
            "body_plain": "Written manually without AI.",
        },
    )
    assert manual_draft.status_code == 201
    forward_draft = client.post(
        f"/api/emails/{message_id}/forward",
        headers=headers,
        json={"to_recipients": "colleague@example.com"},
    )
    assert forward_draft.status_code == 201

    # Every AI endpoint must return 403 AI_OPT_IN_REQUIRED and never call Ollama
    ai_requests = [
        ("post", f"/api/emails/{message_id}/analyze", {}),
        ("post", "/api/emails/analyze-batch", {"message_ids": [message_id]}),
        ("post", f"/api/emails/{message_id}/smart-reply", {"intent": "Acknowledge"}),
        ("post", "/api/emails/ai-compose", {"intent": "Write update"}),
        ("post", f"/api/emails/{message_id}/reply", {"intent": "Confirm"}),
        ("post", f"/api/emails/{message_id}/reply-all", {"intent": "Confirm all"}),
    ]
    with patch("app.services.ai_provider.httpx.Client") as mock_httpx:
        for method, path, payload in ai_requests:
            resp = getattr(client, method)(path, headers=headers, json=payload)
            assert resp.status_code == 403, f"Expected 403 for {path}, got {resp.status_code}: {resp.text}"
            assert resp.json()["detail"]["code"] == "AI_OPT_IN_REQUIRED"
        mock_httpx.assert_not_called()


def test_opt_in_then_opt_out_records_immutable_events_and_toggles_enforcement(ai_opt_in_api):
    client, sessions = ai_opt_in_api
    with sessions() as db:
        user_id, account_id, message_id = _seed_user_with_gmail(db)

    headers = {"Authorization": f"Bearer {create_access_token(user_id)}"}
    assert client.post("/api/beta/consent", headers=headers, json={"accepted": True}).status_code == 200

    # 1. Opt-in
    opt_in_resp = client.put(
        "/api/beta/ai-processing-consent",
        headers=headers,
        json={"enabled": True, "policy_version": "v1.1"},
    )
    assert opt_in_resp.status_code == 200
    assert opt_in_resp.json()["enabled"] is True
    assert opt_in_resp.json()["action"] == "OPT_IN"
    assert opt_in_resp.json()["policy_version"] == "v1.1"
    assert opt_in_resp.json()["changed_at"] is not None

    with sessions() as db:
        events = (
            db.query(AIProcessingConsentEvent)
            .filter_by(user_id=user_id)
            .order_by(AIProcessingConsentEvent.id.asc())
            .all()
        )
        assert len(events) == 1
        assert events[0].action == "OPT_IN"
        assert events[0].enabled is True
        assert events[0].policy_version == "v1.1"
        assert events[0].changed_at is not None
        assert db.query(AuditLog).filter_by(user_id=user_id, action="AI_PROCESSING_OPT_IN").count() == 1

    # Mock Ollama JSON response and verify AI endpoints succeed after Opt-in
    mock_analysis_json = {
        "summary": "Nhắc nộp báo cáo quý trước 17h thứ Sáu.",
        "primary_category": "DEADLINE",
        "secondary_categories": ["TASK"],
        "category_confidence": 0.95,
        "need_reply": True,
        "priority_ai_signal": 0.85,
        "actions": [{"title": "Duyệt báo cáo quý", "description": "Kiểm tra số liệu", "assignee": None, "confidence": 0.9}],
        "deadlines": [{"raw_text": "before Friday 5 PM", "parsed_datetime": None, "confidence": 0.9}],
    }
    mock_reply_json = {
        "subject": "Re: Quarterly report deadline",
        "body": "Đã nhận thông tin, tôi sẽ gửi báo cáo đúng hạn.",
        "tone": "professional",
        "language": "vi",
        "warnings": [],
        "confidence": 0.9,
    }
    with patch("app.services.ai_provider.OllamaAIProvider._chat_json", side_effect=[mock_analysis_json, mock_reply_json]):
        analyze_resp = client.post(f"/api/emails/{message_id}/analyze", headers=headers)
        assert analyze_resp.status_code == 200, analyze_resp.text
        reply_resp = client.post(
            f"/api/emails/{message_id}/smart-reply",
            headers=headers,
            json={"intent": "Xác nhận"},
        )
        assert reply_resp.status_code == 200, reply_resp.text

    # 2. Opt-out
    opt_out_resp = client.put(
        "/api/beta/ai-processing-consent",
        headers=headers,
        json={"enabled": False, "policy_version": "v1.1"},
    )
    assert opt_out_resp.status_code == 200
    assert opt_out_resp.json()["enabled"] is False
    assert opt_out_resp.json()["action"] == "OPT_OUT"

    with sessions() as db:
        events = (
            db.query(AIProcessingConsentEvent)
            .filter_by(user_id=user_id)
            .order_by(AIProcessingConsentEvent.id.asc())
            .all()
        )
        assert len(events) == 2
        assert [e.action for e in events] == ["OPT_IN", "OPT_OUT"]
        assert db.query(AuditLog).filter_by(user_id=user_id, action="AI_PROCESSING_OPT_OUT").count() == 1

    # AI endpoints immediately blocked again while sync & email read keep working
    with patch("app.services.ai_provider.httpx.Client") as mock_httpx:
        blocked = client.post(f"/api/emails/{message_id}/analyze?force=true", headers=headers)
        assert blocked.status_code == 403
        assert blocked.json()["detail"]["code"] == "AI_OPT_IN_REQUIRED"
        mock_httpx.assert_not_called()

    assert client.get("/api/emails", headers=headers).status_code == 200
    with patch.object(GmailClientService, "list_labels", return_value=[]), patch.object(
        GmailClientService, "get_profile", return_value={"historyId": "100"}
    ), patch.object(GmailClientService, "list_messages", return_value={"messages": []}):
        assert client.post(f"/api/connected-accounts/{account_id}/sync/initial", headers=headers).status_code == 200


def test_private_beta_ollama_analyze_failure_returns_503_without_mock_fallback(ai_opt_in_api):
    client, sessions = ai_opt_in_api
    with sessions() as db:
        user_id, _, message_id = _seed_user_with_gmail(db)

    headers = {"Authorization": f"Bearer {create_access_token(user_id)}"}
    assert client.post("/api/beta/consent", headers=headers, json={"accepted": True}).status_code == 200
    assert (
        client.put(
            "/api/beta/ai-processing-consent",
            headers=headers,
            json={"enabled": True, "policy_version": "v1.1"},
        ).status_code
        == 200
    )

    with patch("app.services.ai_provider.OllamaAIProvider._chat_json", side_effect=RuntimeError("Ollama offline")):
        resp = client.post(f"/api/emails/{message_id}/analyze", headers=headers)
        assert resp.status_code == 503
        assert resp.json()["detail"]["code"] == "AI_PROVIDER_UNAVAILABLE"


def test_disabled_cloud_ai_cannot_be_opted_in_and_is_not_disclosed_as_mock(
    ai_opt_in_api, monkeypatch
):
    client, sessions = ai_opt_in_api
    monkeypatch.setattr(settings, "AI_PROVIDER", "disabled")
    with sessions() as db:
        user_id, account_id, message_id = _seed_user_with_gmail(db)

    headers = {"Authorization": f"Bearer {create_access_token(user_id)}"}
    disclosure = client.get("/api/beta/public-disclosure")
    assert disclosure.status_code == 200
    assert disclosure.json()["ai_provider"] == "disabled"
    assert disclosure.json()["ai_status"] == "disabled"
    assert disclosure.json()["ai_opt_in_available"] is False
    assert "ai_endpoint" not in disclosure.json()

    assert client.post("/api/beta/consent", headers=headers, json={"accepted": True}).status_code == 200
    opt_in = client.put(
        "/api/beta/ai-processing-consent",
        headers=headers,
        json={"enabled": True, "policy_version": "v1.1"},
    )
    assert opt_in.status_code == 503
    assert opt_in.json()["detail"]["code"] == "AI_PROVIDER_UNAVAILABLE"

    ai_response = client.post(f"/api/emails/{message_id}/analyze", headers=headers)
    assert ai_response.status_code == 403
    assert ai_response.json()["detail"]["code"] == "AI_OPT_IN_REQUIRED"

    manual_draft = client.post(
        "/api/drafts",
        headers=headers,
        json={
            "connected_account_id": account_id,
            "to_recipients": "peer@example.com",
            "subject": "Manual draft while AI is unavailable",
            "body_plain": "This manual draft does not require AI.",
        },
    )
    assert manual_draft.status_code == 201


def test_stale_ai_policy_consent_does_not_authorize_processing(ai_opt_in_api):
    client, sessions = ai_opt_in_api
    with sessions() as db:
        user_id, _, message_id = _seed_user_with_gmail(db)
        user = db.query(User).filter_by(id=user_id).one()
        user.ai_processing_enabled = True
        db.add(
            AIProcessingConsentEvent(
                user_id=user_id,
                action="OPT_IN",
                enabled=True,
                policy_version="v1.0",
            )
        )
        db.commit()

    headers = {"Authorization": f"Bearer {create_access_token(user_id)}"}
    assert client.post("/api/beta/consent", headers=headers, json={"accepted": True}).status_code == 200
    status = client.get("/api/beta/consent-status", headers=headers)
    assert status.json()["ai_processing_enabled"] is False

    response = client.post(f"/api/emails/{message_id}/analyze", headers=headers)
    assert response.status_code == 403
    assert response.json()["detail"]["code"] == "AI_OPT_IN_REQUIRED"
