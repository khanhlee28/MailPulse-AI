import base64
import uuid
from datetime import datetime, timezone, timedelta
from unittest.mock import patch
from fastapi.testclient import TestClient

from app.main import app
from app.core.security import encrypt_token, decrypt_token
from app.db.session import SessionLocal
from app.models.connected_account import ConnectedAccount
from app.models.email import EmailMessage, EmailThread, EmailLabel, EmailAttachment
from app.models.sync import SyncState
from app.models.security import AuditLog
from app.services.gmail_client_service import GmailClientService
from app.core.config import settings
from test_support import configure_registration_invite

client = TestClient(app)

def create_test_user():
    suffix = uuid.uuid4().hex[:8]
    email = f"user_{suffix}@example.com"
    pwd = "TestPassword123!"
    invite_code = configure_registration_invite(settings, email)
    res = client.post("/api/auth/register", json={
        "email": email,
        "password": pwd,
        "confirm_password": pwd,
        "full_name": f"User {suffix}",
        "invite_code": invite_code,
    })
    assert res.status_code == 201
    data = res.json()
    return data["user"]["id"], email, data["access_token"]

def create_connected_account(user_id: int, email: str, is_default: bool = False, sync_enabled: bool = True):
    db = SessionLocal()
    acc = ConnectedAccount(
        user_id=user_id,
        provider="google",
        email_address=email,
        account_name=email.split("@")[0].title(),
        encrypted_access_token=encrypt_token("ya29.mock_initial_access_token"),
        encrypted_refresh_token=encrypt_token("1//mock_initial_refresh_token"),
        token_expires_at=datetime.now(timezone.utc) + timedelta(hours=1),
        scopes="openid email https://www.googleapis.com/auth/gmail.readonly",
        is_default=is_default,
        sync_enabled=sync_enabled,
        connection_status="connected",
        is_active=True,
    )
    db.add(acc)
    db.flush()
    # Init sync state
    sync_state = SyncState(
        connected_account_id=acc.id,
        sync_status="idle",
        synced_messages_count=0,
    )
    db.add(sync_state)
    db.commit()
    db.refresh(acc)
    acc_id = acc.id
    db.close()
    return acc_id

def make_base64_url(text: str) -> str:
    return base64.urlsafe_b64encode(text.encode("utf-8")).decode("utf-8")

def build_mock_gmail_message(
    msg_id: str,
    thread_id: str,
    subject: str,
    sender: str,
    recipient: str,
    body_text: str,
    body_html: str,
    labels: list,
    history_id: str = "100050",
    has_attachment: bool = False,
):
    parts = [
        {
            "mimeType": "text/plain",
            "body": {"data": make_base64_url(body_text)},
        },
        {
            "mimeType": "text/html",
            "body": {"data": make_base64_url(body_html)},
        },
    ]
    if has_attachment:
        parts.append({
            "mimeType": "application/pdf",
            "filename": "document_sample.pdf",
            "body": {"attachmentId": f"att_{msg_id}_1", "size": 15420},
        })

    return {
        "id": msg_id,
        "threadId": thread_id,
        "snippet": body_text[:80],
        "historyId": history_id,
        "internalDate": str(int(datetime.now(timezone.utc).timestamp() * 1000)),
        "labelIds": labels,
        "payload": {
            "headers": [
                {"name": "Subject", "value": subject},
                {"name": "From", "value": sender},
                {"name": "To", "value": recipient},
                {"name": "Date", "value": "Sat, 10 Oct 2026 10:00:00 +0000"},
            ],
            "parts": parts,
        },
    }

def test_milestone6_sync_suite():
    print("\n=== STARTING MILESTONE 6 GMAIL SYNC ENGINE & UNIFIED INBOX TEST SUITE ===")

    # 21. /health vẫn healthy
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"
    print(" [PASS] 21. /health endpoint is healthy and database is connected")

    # Create User A and User B
    user_a_id, user_a_email, token_a = create_test_user()
    user_b_id, user_b_email, token_b = create_test_user()
    headers_a = {"Authorization": f"Bearer {token_a}"}
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # Setup 2 Gmail accounts for User A (Multi-Gmail) and 1 for User B
    suffix = uuid.uuid4().hex[:6]
    gmail_a1 = f"personal_{suffix}@gmail.com"
    gmail_a2 = f"work_{suffix}@gmail.com"
    gmail_b1 = f"user_b_{suffix}@gmail.com"

    acc_a1_id = create_connected_account(user_a_id, gmail_a1, is_default=True, sync_enabled=True)
    acc_a2_id = create_connected_account(user_a_id, gmail_a2, is_default=False, sync_enabled=True)
    acc_b1_id = create_connected_account(user_b_id, gmail_b1, is_default=True, sync_enabled=True)

    # 1. Sync endpoint không auth -> 401
    res = client.post(f"/api/connected-accounts/{acc_a1_id}/sync/initial")
    assert res.status_code == 401
    print(" [PASS] 1. Sync endpoint without authentication rejected (401)")

    # 2. User A không sync account User B
    res = client.post(f"/api/connected-accounts/{acc_b1_id}/sync/initial", headers=headers_a)
    assert res.status_code == 404, f"Cross-tenant sync must be 404: {res.text}"
    print(" [PASS] 2. User A cannot sync User B's account (404 isolation)")

    # 3. Sync disabled account -> reject
    # Temporarily disable sync on acc_a2
    client.patch(f"/api/connected-accounts/{acc_a2_id}/sync", headers=headers_a, json={"sync_enabled": False})
    res = client.post(f"/api/connected-accounts/{acc_a2_id}/sync/initial", headers=headers_a)
    assert res.status_code == 400
    assert "paused or disabled" in res.json()["detail"].lower()
    # Re-enable sync
    client.patch(f"/api/connected-accounts/{acc_a2_id}/sync", headers=headers_a, json={"sync_enabled": True})
    print(" [PASS] 3. Sync on disabled account properly rejected (400)")

    # Prepare Mock Gmail Data for Account A1
    mock_labels = [
        {"id": "INBOX", "name": "INBOX", "type": "system"},
        {"id": "UNREAD", "name": "UNREAD", "type": "system"},
        {"id": "STARRED", "name": "STARRED", "type": "system"},
        {"id": "Label_1", "name": "Work Projects", "type": "user"},
    ]

    msg_1 = build_mock_gmail_message(
        msg_id=f"gm_msg_{suffix}_1",
        thread_id=f"gm_th_{suffix}_1",
        subject="Welcome to MailPulse AI Team",
        sender="Alex Boss <alex.boss@company.com>",
        recipient=gmail_a1,
        body_text="Hi there, welcome to the engineering team. Check out the attached roadmap.",
        body_html="<p>Hi there, welcome to the engineering team. Check out the attached roadmap.</p>",
        labels=["INBOX", "UNREAD", "STARRED", "Label_1"],
        history_id="100010",
        has_attachment=True,
    )

    msg_2 = build_mock_gmail_message(
        msg_id=f"gm_msg_{suffix}_2",
        thread_id=f"gm_th_{suffix}_1",  # Same thread
        subject="Re: Welcome to MailPulse AI Team",
        sender="Sarah Lead <sarah.lead@company.com>",
        recipient=gmail_a1,
        body_text="Looking forward to collaborating with you!",
        body_html="<p>Looking forward to collaborating with you!</p>",
        labels=["INBOX"],
        history_id="100020",
        has_attachment=False,
    )

    # 4. Initial sync success
    with patch.object(GmailClientService, "list_labels", return_value=mock_labels), \
         patch.object(GmailClientService, "get_profile", return_value={"historyId": "100020"}), \
         patch.object(GmailClientService, "list_messages", return_value={"messages": [{"id": msg_1["id"]}, {"id": msg_2["id"]}]}), \
         patch.object(GmailClientService, "get_message", side_effect=lambda acc, mid, **kwargs: msg_1 if mid == msg_1["id"] else msg_2):
        res = client.post(f"/api/connected-accounts/{acc_a1_id}/sync/initial", headers=headers_a)
        assert res.status_code == 200, f"Initial sync failed: {res.text}"
        sync_res = res.json()
        assert sync_res["synced_messages"] == 2
        assert sync_res["synced_threads"] == 1
        assert sync_res["attachments"] == 1
        assert sync_res["status"] == "completed"
    print(" [PASS] 4. Initial sync succeeded and returned summary")

    # 5. Messages saved
    db = SessionLocal()
    saved_msgs = db.query(EmailMessage).filter(EmailMessage.connected_account_id == acc_a1_id).all()
    assert len(saved_msgs) == 2
    m1_db = next(m for m in saved_msgs if m.gmail_message_id == msg_1["id"])
    assert m1_db.subject == "Welcome to MailPulse AI Team"
    assert m1_db.is_read is False  # UNREAD label present
    assert m1_db.is_starred is True
    assert m1_db.has_attachments is True
    print(" [PASS] 5. Messages successfully saved in email_messages table")

    # 6. Threads saved
    saved_threads = db.query(EmailThread).filter(EmailThread.connected_account_id == acc_a1_id).all()
    assert len(saved_threads) == 1
    th_db = saved_threads[0]
    assert th_db.gmail_thread_id == f"gm_th_{suffix}_1"
    assert th_db.message_count == 2
    assert th_db.is_starred is True
    print(" [PASS] 6. Threads aggregated and saved in email_threads table")

    # 7. Labels saved & mapped
    saved_labels = db.query(EmailLabel).filter(EmailLabel.connected_account_id == acc_a1_id).all()
    assert len(saved_labels) >= 4
    # Check message 1 labels
    m1_labels = [assoc.label.name for assoc in m1_db.message_labels]
    assert "INBOX" in m1_labels
    assert "Work Projects" in m1_labels
    print(" [PASS] 7. Labels saved in email_labels and mapped via email_message_labels")

    # 8. Attachments metadata saved
    saved_att = db.query(EmailAttachment).filter(EmailAttachment.message_id == m1_db.id).first()
    assert saved_att is not None
    assert saved_att.filename == "document_sample.pdf"
    assert saved_att.mime_type == "application/pdf"
    assert saved_att.size_bytes == 15420
    print(" [PASS] 8. Attachment metadata saved in email_attachments table")

    # 9. SyncState created & updated
    st_db = db.query(SyncState).filter(SyncState.connected_account_id == acc_a1_id).first()
    assert st_db is not None
    assert st_db.sync_status == "completed"
    assert st_db.history_id == "100020"
    assert st_db.synced_messages_count == 2
    db.close()
    print(" [PASS] 9. SyncState updated with history cursor and completed status")

    # Sync Account A2 with 1 message to test Multi-Gmail Unified Inbox
    msg_a2 = build_mock_gmail_message(
        msg_id=f"gm_msg_{suffix}_a2",
        thread_id=f"gm_th_{suffix}_a2",
        subject="Important Client Contract",
        sender="Client Partner <client@partner.com>",
        recipient=gmail_a2,
        body_text="Please review the contract attached.",
        body_html="<p>Please review the contract attached.</p>",
        labels=["INBOX", "UNREAD"],
        history_id="200010",
        has_attachment=False,
    )
    with patch.object(GmailClientService, "list_labels", return_value=mock_labels), \
         patch.object(GmailClientService, "get_profile", return_value={"historyId": "200010"}), \
         patch.object(GmailClientService, "list_messages", return_value={"messages": [{"id": msg_a2["id"]}]}), \
         patch.object(GmailClientService, "get_message", return_value=msg_a2):
        res = client.post(f"/api/connected-accounts/{acc_a2_id}/sync/initial", headers=headers_a)
        assert res.status_code == 200
    print(" [PASS] Multi-Gmail account A2 synchronized")

    # 10. Incremental sync success
    msg_3 = build_mock_gmail_message(
        msg_id=f"gm_msg_{suffix}_3",
        thread_id=f"gm_th_{suffix}_3",
        subject="Security Advisory Notification",
        sender="Security Team <security@cloud.com>",
        recipient=gmail_a1,
        body_text="System update completed.",
        body_html="<p>System update completed.</p>",
        labels=["INBOX"],
        history_id="100050",
    )
    mock_history_resp = {
        "historyId": "100050",
        "history": [
            {
                "messagesAdded": [{"message": {"id": msg_3["id"]}}]
            }
        ]
    }
    with patch.object(GmailClientService, "list_labels", return_value=mock_labels), \
         patch.object(GmailClientService, "list_history", return_value=mock_history_resp), \
         patch.object(GmailClientService, "get_message", return_value=msg_3):
        res = client.post(f"/api/connected-accounts/{acc_a1_id}/sync", headers=headers_a)
        assert res.status_code == 200
        inc_data = res.json()
        assert inc_data["synced_messages"] == 1
        assert inc_data["status"] == "completed"
    print(" [PASS] 10. Incremental sync via History API succeeded")

    # 11. Duplicate messages không tạo bản ghi mới (Idempotent check)
    with patch.object(GmailClientService, "list_labels", return_value=mock_labels), \
         patch.object(GmailClientService, "get_profile", return_value={"historyId": "100050"}), \
         patch.object(GmailClientService, "list_messages", return_value={"messages": [{"id": msg_1["id"]}]}), \
         patch.object(GmailClientService, "get_message", return_value=msg_1):
        res = client.post(f"/api/connected-accounts/{acc_a1_id}/sync/initial", headers=headers_a)
        assert res.status_code == 200

    db = SessionLocal()
    total_acc_a1_msgs = db.query(EmailMessage).filter(EmailMessage.connected_account_id == acc_a1_id).count()
    assert total_acc_a1_msgs == 3, f"Expected 3 messages for A1, found {total_acc_a1_msgs} (duplicate detected!)"
    db.close()
    print(" [PASS] 11. Duplicate messages upserted idempotently without duplicating records")

    # 12. Unified Inbox trả email từ nhiều Gmail
    res = client.get("/api/emails", headers=headers_a)
    assert res.status_code == 200
    inbox_data = res.json()
    assert inbox_data["total"] == 4, f"Expected 4 total emails for User A (3 from A1, 1 from A2), got {inbox_data['total']}"
    # Verify account_email field exists on messages
    account_emails = {item["account_email"] for item in inbox_data["items"]}
    assert gmail_a1 in account_emails
    assert gmail_a2 in account_emails
    print(" [PASS] 12. Unified Inbox returned merged emails from multiple connected Gmail accounts")

    # 13. Filter theo account hoạt động
    res = client.get(f"/api/emails?account_id={acc_a2_id}", headers=headers_a)
    assert res.status_code == 200
    a2_emails = res.json()
    assert a2_emails["total"] == 1
    assert a2_emails["items"][0]["account_email"] == gmail_a2
    print(" [PASS] 13. Filter by account_id works correctly")

    # 14. Filter unread hoạt động
    res = client.get("/api/emails?is_read=false", headers=headers_a)
    assert res.status_code == 200
    unread_emails = res.json()
    assert all(not m["is_read"] for m in unread_emails["items"])
    assert unread_emails["total"] >= 2
    print(" [PASS] 14. Filter by unread status works correctly")

    # 15. Search hoạt động (subject, sender, snippet)
    res = client.get("/api/emails?search=Contract", headers=headers_a)
    assert res.status_code == 200
    search_data = res.json()
    assert search_data["total"] == 1
    assert "Contract" in search_data["items"][0]["subject"]
    print(" [PASS] 15. Search across subject/sender/snippet works correctly")

    # 16. Pagination hoạt động
    res = client.get("/api/emails?page=1&page_size=2", headers=headers_a)
    assert res.status_code == 200
    pag_data = res.json()
    assert len(pag_data["items"]) == 2
    assert pag_data["page"] == 1
    assert pag_data["page_size"] == 2
    assert pag_data["total"] == 4
    print(" [PASS] 16. Pagination (page, page_size, total) works correctly")

    # 17. Email detail ownership isolation
    # Get ID of a message belonging to User A
    m1_local_id = m1_db.id
    res = client.get(f"/api/emails/{m1_local_id}", headers=headers_a)
    assert res.status_code == 200
    detail = res.json()
    assert detail["subject"] == "Welcome to MailPulse AI Team"
    assert len(detail["attachments"]) == 1
    assert detail["attachments"][0]["filename"] == "document_sample.pdf"

    # User B attempts to access User A's email detail
    res = client.get(f"/api/emails/{m1_local_id}", headers=headers_b)
    assert res.status_code == 404, f"Cross-tenant access must return 404: {res.text}"
    print(" [PASS] 17. Email detail ownership isolation enforced (User B blocked with 404)")

    # 18. Thread detail hoạt động
    th_local_id = th_db.id
    res = client.get(f"/api/threads/{th_local_id}", headers=headers_a)
    assert res.status_code == 200
    th_detail = res.json()
    assert th_detail["id"] == th_local_id
    assert len(th_detail["messages"]) == 2
    # Verify chronological order
    t1 = th_detail["messages"][0]["internal_date"]
    t2 = th_detail["messages"][1]["internal_date"]
    assert t1 <= t2
    print(" [PASS] 18. Thread detail returned messages in chronological order")

    # 19. Google token refresh flow hoạt động
    db = SessionLocal()
    acc_refresh_test = db.query(ConnectedAccount).filter(ConnectedAccount.id == acc_a1_id).first()
    # Simulate token expired
    acc_refresh_test.token_expires_at = datetime.now(timezone.utc) - timedelta(hours=2)
    db.commit()

    mock_refresh_response = {
        "access_token": "ya29.refreshed_access_token_success",
        "expires_in": 3600,
    }
    with patch("httpx.Client.post") as mock_post:
        mock_post.return_value.status_code = 200
        mock_post.return_value.json.return_value = mock_refresh_response
        svc = GmailClientService(db)
        new_token = svc.get_valid_access_token(acc_refresh_test)
        assert new_token == "ya29.refreshed_access_token_success"

    # Check updated in DB
    db.refresh(acc_refresh_test)
    assert decrypt_token(acc_refresh_test.encrypted_access_token) == "ya29.refreshed_access_token_success"
    db.close()
    print(" [PASS] 19. Google token refresh flow refreshed and encrypted new access token")

    # 20. Gmail API error không crash backend
    db = SessionLocal()
    acc_clean = db.query(ConnectedAccount).filter(ConnectedAccount.id == acc_a1_id).first()
    acc_clean.connection_status = "connected"
    acc_clean.is_active = True
    acc_clean.token_expires_at = datetime.now(timezone.utc) + timedelta(hours=2)
    db.commit()
    db.close()

    with patch.object(GmailClientService, "list_labels", return_value=[{"id": "INBOX", "name": "INBOX", "type": "system"}]), \
         patch.object(GmailClientService, "get_profile", return_value={"historyId": "100100"}), \
         patch.object(GmailClientService, "list_messages", side_effect=Exception("Simulated Google Quota Exceeded")):
        res = client.post(f"/api/connected-accounts/{acc_a1_id}/sync/initial", headers=headers_a)
        assert res.status_code == 500
        assert "Gmail initial sync failed" in res.json()["detail"]
    # Check that sync_status was updated to error
    res = client.get(f"/api/connected-accounts/{acc_a1_id}/sync/status", headers=headers_a)
    assert res.status_code == 200
    assert res.json()["sync_status"] == "error"
    print(" [PASS] 20. Gmail API quota/network failure handled gracefully without crashing")

    # 22. Milestone 4 auth regression pass
    from app.core.rate_limiter import login_rate_limiter
    login_rate_limiter.history.clear()
    from test_auth_flow import test_full_auth_suite
    test_full_auth_suite()
    print(" [PASS] 22. Milestone 4 Authentication regression suite passed 100%")

    # OAuth security regressions are collected independently by pytest.

    print("\n ALL MILESTONE 6 GMAIL SYNC ENGINE & UNIFIED INBOX TESTS PASSED SUCCESSFULLY! ")

if __name__ == "__main__":
    test_milestone6_sync_suite()
