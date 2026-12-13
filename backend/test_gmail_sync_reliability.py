import base64
from datetime import datetime, timedelta, timezone
from unittest.mock import Mock, patch
from uuid import uuid4

import pytest
from cryptography.fernet import Fernet
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import settings
from app.core.security import create_access_token, encrypt_token
from app.db.base import Base
from app.db.session import get_db
import app.models  # noqa: F401
from app.main import app
from app.models.connected_account import ConnectedAccount
from app.models.email import EmailAttachment, EmailMessage, EmailThread
from app.models.sync import SyncState
from app.models.user import User
from app.repositories.sync_state_repository import SyncStateRepository
from app.services.gmail_client_service import GmailClientService


@pytest.fixture
def sync_context(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "ENVIRONMENT", "development")
    monkeypatch.setattr(settings, "JWT_SECRET_KEY", "sync-test-signing-key-at-least-32-bytes")
    monkeypatch.setattr(settings, "TOKEN_ENCRYPTION_KEY", Fernet.generate_key().decode())
    monkeypatch.setattr(settings, "AI_PROVIDER", "mock")

    engine = create_engine(f"sqlite:///{tmp_path / 'gmail-sync.sqlite'}")
    Base.metadata.create_all(bind=engine)
    test_sessions = sessionmaker(bind=engine, autoflush=False, autocommit=False)

    def override_get_db():
        db = test_sessions()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    db = test_sessions()
    user = User(
        email=f"sync-{uuid4().hex}@example.test",
        hashed_password="unused",
        full_name="Sync Test",
        is_active=True,
    )
    db.add(user)
    db.flush()
    account = ConnectedAccount(
        user_id=user.id,
        provider="google",
        email_address=f"sync-{uuid4().hex}@gmail.test",
        encrypted_access_token=encrypt_token("test-access-token"),
        encrypted_refresh_token=encrypt_token("test-refresh-token"),
        token_expires_at=datetime.now(timezone.utc) + timedelta(hours=1),
        scopes="https://www.googleapis.com/auth/gmail.readonly",
        is_default=True,
        sync_enabled=True,
        connection_status="connected",
        is_active=True,
    )
    db.add(account)
    db.flush()
    sync_state = SyncState(
        connected_account_id=account.id,
        history_id="100",
        sync_status="completed",
        synced_messages_count=0,
    )
    db.add(sync_state)
    db.commit()
    context = {
        "account_id": account.id,
        "token": create_access_token(user.id),
        "sessions": test_sessions,
    }
    db.close()

    with TestClient(app) as client:
        context["client"] = client
        yield context

    app.dependency_overrides.pop(get_db, None)
    engine.dispose()


def _gmail_message(message_id, thread_id, labels=None):
    body = base64.urlsafe_b64encode(b"Test message body").decode("ascii")
    return {
        "id": message_id,
        "threadId": thread_id,
        "historyId": "150",
        "internalDate": str(int(datetime.now(timezone.utc).timestamp() * 1000)),
        "snippet": "Test message",
        "labelIds": labels or ["INBOX"],
        "payload": {
            "headers": [
                {"name": "Subject", "value": f"Subject {message_id}"},
                {"name": "From", "value": "sender@example.test"},
                {"name": "To", "value": "recipient@example.test"},
            ],
            "parts": [
                {"mimeType": "text/plain", "body": {"data": body}},
            ],
        },
    }


def _sync_headers(context):
    return {"Authorization": f"Bearer {context['token']}"}


def test_incremental_sync_processes_every_history_page(sync_context):
    account_id = sync_context["account_id"]
    first = _gmail_message("message-1", "thread-1")
    second = _gmail_message("message-2", "thread-2")
    requested_tokens = []

    def list_history(account, start_history_id, max_results=100, page_token=None):
        requested_tokens.append(page_token)
        if page_token is None:
            return {
                "historyId": "120",
                "nextPageToken": "history-page-2",
                "history": [{"messagesAdded": [{"message": {"id": "message-1"}}]}],
            }
        return {
            "historyId": "150",
            "history": [{"messagesAdded": [{"message": {"id": "message-2"}}]}],
        }

    with (
        patch.object(GmailClientService, "list_labels", return_value=[]),
        patch.object(GmailClientService, "list_history", side_effect=list_history),
        patch.object(
            GmailClientService,
            "get_message",
            side_effect=lambda account, message_id, **kwargs: {
                "message-1": first,
                "message-2": second,
            }[message_id],
        ),
    ):
        response = sync_context["client"].post(
            f"/api/connected-accounts/{account_id}/sync",
            headers=_sync_headers(sync_context),
        )

    assert response.status_code == 200, response.text
    assert response.json()["synced_messages"] == 2
    assert requested_tokens == [None, "history-page-2"]

    db = sync_context["sessions"]()
    state = db.query(SyncState).filter_by(connected_account_id=account_id).one()
    messages = db.query(EmailMessage).filter_by(connected_account_id=account_id).all()
    thread = db.query(EmailThread).filter_by(gmail_thread_id="thread-1").one()
    assert state.history_id == "150"
    assert len(messages) == 2
    assert thread.message_count == 1
    db.close()


def test_incremental_sync_does_not_advance_cursor_after_message_failure(sync_context):
    account_id = sync_context["account_id"]
    history = {
        "historyId": "200",
        "history": [{"messagesAdded": [{"message": {"id": "message-fails"}}]}],
    }

    with (
        patch.object(GmailClientService, "list_labels", return_value=[]),
        patch.object(GmailClientService, "list_history", return_value=history),
        patch.object(GmailClientService, "get_message", side_effect=RuntimeError("temporary Gmail failure")),
    ):
        response = sync_context["client"].post(
            f"/api/connected-accounts/{account_id}/sync",
            headers=_sync_headers(sync_context),
        )

    assert response.status_code == 500
    db = sync_context["sessions"]()
    state = db.query(SyncState).filter_by(connected_account_id=account_id).one()
    assert state.history_id == "100"
    assert state.sync_status == "error"
    db.close()


def test_repeated_history_page_token_fails_without_advancing_cursor(sync_context):
    account_id = sync_context["account_id"]

    with (
        patch.object(GmailClientService, "list_labels", return_value=[]),
        patch.object(
            GmailClientService,
            "list_history",
            return_value={"historyId": "200", "nextPageToken": "repeated", "history": []},
        ) as list_history,
    ):
        response = sync_context["client"].post(
            f"/api/connected-accounts/{account_id}/sync",
            headers=_sync_headers(sync_context),
        )

    assert response.status_code == 500
    assert list_history.call_count == 2
    db = sync_context["sessions"]()
    state = db.query(SyncState).filter_by(connected_account_id=account_id).one()
    assert state.history_id == "100"
    assert state.sync_status == "error"
    db.close()


def test_incremental_sync_removes_gmail_deleted_message_and_empty_thread(sync_context):
    account_id = sync_context["account_id"]
    db = sync_context["sessions"]()
    thread = EmailThread(
        connected_account_id=account_id,
        gmail_thread_id="deleted-thread",
        message_count=1,
    )
    db.add(thread)
    db.flush()
    message = EmailMessage(
        connected_account_id=account_id,
        gmail_message_id="deleted-message",
        thread_id=thread.id,
        sender="sender@example.test",
    )
    db.add(message)
    db.flush()
    db.add(
        EmailAttachment(
            message_id=message.id,
            filename="old.pdf",
            gmail_attachment_id="attachment-1",
        )
    )
    db.commit()
    db.close()

    history = {
        "historyId": "200",
        "history": [
            {"messagesDeleted": [{"message": {"id": "deleted-message"}}]},
        ],
    }
    with (
        patch.object(GmailClientService, "list_labels", return_value=[]),
        patch.object(GmailClientService, "list_history", return_value=history),
        patch.object(GmailClientService, "get_message") as get_message,
    ):
        response = sync_context["client"].post(
            f"/api/connected-accounts/{account_id}/sync",
            headers=_sync_headers(sync_context),
        )

    assert response.status_code == 200, response.text
    get_message.assert_not_called()
    db = sync_context["sessions"]()
    assert db.query(EmailMessage).filter_by(gmail_message_id="deleted-message").count() == 0
    assert db.query(EmailAttachment).filter_by(gmail_attachment_id="attachment-1").count() == 0
    assert db.query(EmailThread).filter_by(gmail_thread_id="deleted-thread").count() == 0
    db.close()


def test_deleting_latest_message_recomputes_thread_summary(sync_context):
    account_id = sync_context["account_id"]
    older_date = datetime(2025, 1, 1, tzinfo=timezone.utc)
    latest_date = datetime(2025, 1, 2, tzinfo=timezone.utc)
    db = sync_context["sessions"]()
    thread = EmailThread(
        connected_account_id=account_id,
        gmail_thread_id="summary-thread",
        subject="Latest message",
        snippet="Latest snippet",
        last_message_date=latest_date,
        message_count=2,
    )
    db.add(thread)
    db.flush()
    db.add_all(
        [
            EmailMessage(
                connected_account_id=account_id,
                gmail_message_id="older-message",
                thread_id=thread.id,
                sender="sender@example.test",
                subject="Older message",
                snippet="Older snippet",
                internal_date=older_date,
            ),
            EmailMessage(
                connected_account_id=account_id,
                gmail_message_id="latest-message",
                thread_id=thread.id,
                sender="sender@example.test",
                subject="Latest message",
                snippet="Latest snippet",
                internal_date=latest_date,
            ),
        ]
    )
    db.commit()
    db.close()

    history = {
        "historyId": "200",
        "history": [{"messagesDeleted": [{"message": {"id": "latest-message"}}]}],
    }
    with (
        patch.object(GmailClientService, "list_labels", return_value=[]),
        patch.object(GmailClientService, "list_history", return_value=history),
    ):
        response = sync_context["client"].post(
            f"/api/connected-accounts/{account_id}/sync",
            headers=_sync_headers(sync_context),
        )

    assert response.status_code == 200, response.text
    db = sync_context["sessions"]()
    thread = db.query(EmailThread).filter_by(gmail_thread_id="summary-thread").one()
    assert thread.message_count == 1
    assert thread.subject == "Older message"
    assert thread.snippet == "Older snippet"
    assert thread.last_message_date.replace(tzinfo=timezone.utc) == older_date
    db.close()


def test_reprocessing_message_keeps_thread_aggregates_accurate(sync_context):
    account_id = sync_context["account_id"]
    db = sync_context["sessions"]()
    thread = EmailThread(
        connected_account_id=account_id,
        gmail_thread_id="existing-thread",
        message_count=1,
        is_unread=False,
        is_starred=True,
    )
    db.add(thread)
    db.flush()
    db.add(
        EmailMessage(
            connected_account_id=account_id,
            gmail_message_id="existing-message",
            thread_id=thread.id,
            sender="sender@example.test",
            is_read=True,
            is_starred=True,
        )
    )
    db.commit()
    db.close()

    history = {
        "historyId": "200",
        "history": [{"labelsRemoved": [{"message": {"id": "existing-message"}}]}],
    }
    updated_message = _gmail_message(
        "existing-message",
        "existing-thread",
        labels=["INBOX", "UNREAD"],
    )
    with (
        patch.object(GmailClientService, "list_labels", return_value=[]),
        patch.object(GmailClientService, "list_history", return_value=history),
        patch.object(GmailClientService, "get_message", return_value=updated_message),
    ):
        response = sync_context["client"].post(
            f"/api/connected-accounts/{account_id}/sync",
            headers=_sync_headers(sync_context),
        )

    assert response.status_code == 200, response.text
    db = sync_context["sessions"]()
    thread = db.query(EmailThread).filter_by(gmail_thread_id="existing-thread").one()
    assert thread.message_count == 1
    assert thread.is_unread is True
    assert thread.is_starred is False
    db.close()


def test_expired_history_rebuilds_all_pages_and_reconciles_cached_messages(sync_context):
    account_id = sync_context["account_id"]
    db = sync_context["sessions"]()
    old_thread = EmailThread(
        connected_account_id=account_id,
        gmail_thread_id="old-thread",
        message_count=1,
    )
    db.add(old_thread)
    db.flush()
    db.add(
        EmailMessage(
            connected_account_id=account_id,
            gmail_message_id="stale-message",
            thread_id=old_thread.id,
            sender="sender@example.test",
        )
    )
    db.commit()
    db.close()

    first = _gmail_message("current-1", "current-thread-1")
    second = _gmail_message("current-2", "current-thread-2")
    requested_list_tokens = []

    def list_history(account, start_history_id, max_results=100, page_token=None):
        raise ValueError("HISTORY_EXPIRED")

    def list_messages(account, max_results=50, page_token=None, query=None, include_spam_trash=False):
        requested_list_tokens.append((page_token, include_spam_trash))
        if page_token is None:
            return {
                "messages": [{"id": "current-1"}],
                "nextPageToken": "messages-page-2",
            }
        return {"messages": [{"id": "current-2"}]}

    with (
        patch.object(GmailClientService, "list_labels", return_value=[]),
        patch.object(GmailClientService, "list_history", side_effect=list_history),
        patch.object(GmailClientService, "get_profile", return_value={"historyId": "500"}),
        patch.object(GmailClientService, "list_messages", side_effect=list_messages),
        patch.object(
            GmailClientService,
            "get_message",
            side_effect=lambda account, message_id, **kwargs: {
                "current-1": first,
                "current-2": second,
            }[message_id],
        ),
    ):
        response = sync_context["client"].post(
            f"/api/connected-accounts/{account_id}/sync",
            headers=_sync_headers(sync_context),
        )

    assert response.status_code == 200, response.text
    assert requested_list_tokens == [(None, True), ("messages-page-2", True)]
    db = sync_context["sessions"]()
    state = db.query(SyncState).filter_by(connected_account_id=account_id).one()
    ids = {
        row[0]
        for row in db.query(EmailMessage.gmail_message_id)
        .filter_by(connected_account_id=account_id)
        .all()
    }
    assert state.sync_status == "completed"
    assert state.history_id == "500"
    assert ids == {"current-1", "current-2"}
    assert db.query(EmailThread).filter_by(gmail_thread_id="old-thread").count() == 0
    db.close()


def test_failed_full_resync_keeps_old_cache_and_cursor(sync_context):
    account_id = sync_context["account_id"]
    db = sync_context["sessions"]()
    thread = EmailThread(
        connected_account_id=account_id,
        gmail_thread_id="old-thread",
        message_count=1,
    )
    db.add(thread)
    db.flush()
    db.add(
        EmailMessage(
            connected_account_id=account_id,
            gmail_message_id="old-message",
            thread_id=thread.id,
            sender="sender@example.test",
        )
    )
    db.commit()
    db.close()

    def list_history(account, start_history_id, max_results=100, page_token=None):
        raise ValueError("HISTORY_EXPIRED")

    def list_messages(account, max_results=50, page_token=None, query=None, include_spam_trash=False):
        if page_token is None:
            return {
                "messages": [{"id": "current-message"}],
                "nextPageToken": "messages-page-2",
            }
        return {"messages": [{"id": "unavailable-message"}]}

    with (
        patch.object(GmailClientService, "list_labels", return_value=[]),
        patch.object(GmailClientService, "list_history", side_effect=list_history),
        patch.object(GmailClientService, "get_profile", return_value={"historyId": "500"}),
        patch.object(GmailClientService, "list_messages", side_effect=list_messages),
        patch.object(
            GmailClientService,
            "get_message",
            side_effect=[
                _gmail_message("current-message", "current-thread"),
                RuntimeError("temporary Gmail failure"),
            ],
        ),
    ):
        response = sync_context["client"].post(
            f"/api/connected-accounts/{account_id}/sync",
            headers=_sync_headers(sync_context),
        )

    assert response.status_code == 500
    db = sync_context["sessions"]()
    state = db.query(SyncState).filter_by(connected_account_id=account_id).one()
    assert state.history_id == "100"
    assert db.query(EmailMessage).filter_by(gmail_message_id="old-message").count() == 1
    assert db.query(EmailThread).filter_by(gmail_thread_id="old-thread").count() == 1
    db.close()


def test_initial_sync_uses_profile_cursor_not_message_history(sync_context):
    account_id = sync_context["account_id"]
    message = _gmail_message("initial-message", "initial-thread")

    with (
        patch.object(GmailClientService, "list_labels", return_value=[]),
        patch.object(GmailClientService, "get_profile", return_value={"historyId": "250"}),
        patch.object(
            GmailClientService,
            "list_messages",
            return_value={"messages": [{"id": "initial-message"}]},
        ),
        patch.object(GmailClientService, "get_message", return_value=message),
    ):
        response = sync_context["client"].post(
            f"/api/connected-accounts/{account_id}/sync/initial",
            headers=_sync_headers(sync_context),
        )

    assert response.status_code == 200, response.text
    db = sync_context["sessions"]()
    state = db.query(SyncState).filter_by(connected_account_id=account_id).one()
    assert state.history_id == "250"
    db.close()


def test_gmail_client_retries_rate_limited_get(sync_context):
    db = sync_context["sessions"]()
    account = db.query(ConnectedAccount).filter_by(id=sync_context["account_id"]).one()
    client = Mock()
    rate_limited = Mock(status_code=429, headers={"Retry-After": "0"}, text="rate limited")
    success = Mock(status_code=200)
    success.json.return_value = {"historyId": "300"}
    client.get.side_effect = [rate_limited, success]
    client_context = Mock()
    client_context.__enter__ = Mock(return_value=client)
    client_context.__exit__ = Mock(return_value=None)

    with (
        patch.object(GmailClientService, "get_valid_access_token", return_value="access-token"),
        patch("app.services.gmail_client_service.httpx.Client", return_value=client_context),
        patch("app.services.gmail_client_service.time.sleep") as sleep,
    ):
        response = GmailClientService(db).list_history(account, start_history_id="250")

    assert response == {"historyId": "300"}
    assert client.get.call_count == 2
    sleep.assert_called_once_with(0)
    db.close()


def test_sync_claim_rejects_concurrent_request_and_reclaims_stale_state(sync_context):
    db = sync_context["sessions"]()
    state = db.query(SyncState).filter_by(
        connected_account_id=sync_context["account_id"]
    ).one()
    repository = SyncStateRepository(db)
    stale_before = datetime.now(timezone.utc) - timedelta(minutes=30)

    assert repository.try_set_syncing(state, stale_before) is True
    assert repository.try_set_syncing(state, stale_before) is False

    state.updated_at = datetime.now(timezone.utc) - timedelta(minutes=31)
    db.commit()
    assert repository.try_set_syncing(state, stale_before) is True
    assert state.sync_status == "syncing"
    db.close()
