import base64
import re
import logging
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Dict, Any, Optional, List
import httpx
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.connected_account import ConnectedAccount
from app.models.email import EmailDraft
from app.services.gmail_client_service import GmailClientService, GMAIL_API_BASE
from app.services.google_oauth_service import has_compose_scope

logger = logging.getLogger("mailpulse.compose")

class GmailComposeService:
    def __init__(self, db: Session):
        self.db = db
        self.client_service = GmailClientService(db)

    def validate_headers(self, subject: Optional[str], to_recipients: Optional[str], cc_recipients: Optional[str] = None, bcc_recipients: Optional[str] = None) -> None:
        """Prevent CRLF header injection attacks."""
        for field_name, value in [("Subject", subject), ("To", to_recipients), ("Cc", cc_recipients), ("Bcc", bcc_recipients)]:
            if value and any(c in value for c in ["\r", "\n"]):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Header injection detected: Carriage return or newline character is forbidden in {field_name}."
                )

    def validate_scope_and_status(self, account: ConnectedAccount) -> None:
        """Ensure connected account has valid status and gmail.compose scope."""
        if not account.is_active or account.connection_status != "connected":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Connected account {account.email_address} is disconnected or inactive."
            )

        if not has_compose_scope(account.scopes):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Tài khoản Gmail này hiện chưa có quyền soạn thảo hoặc gửi thư (gmail.compose). Vui lòng vào Cài đặt tài khoản và kết nối lại (Re-connect) tài khoản để cấp bổ sung quyền truy cập."
            )

    def build_mime_raw(self, account: ConnectedAccount, draft: EmailDraft) -> str:
        """Construct RFC 2822 MIME message and return base64url encoded string."""
        self.validate_headers(draft.subject, draft.to_recipients, draft.cc_recipients, draft.bcc_recipients)

        msg = MIMEMultipart("alternative")
        msg["From"] = account.email_address
        msg["To"] = draft.to_recipients or ""
        if draft.cc_recipients:
            msg["Cc"] = draft.cc_recipients
        if draft.bcc_recipients:
            msg["Bcc"] = draft.bcc_recipients
        msg["Subject"] = draft.subject or ""

        if draft.in_reply_to_message_id:
            clean_in_reply = draft.in_reply_to_message_id.strip().strip("<>").strip()
            if clean_in_reply:
                msg["In-Reply-To"] = f"<{clean_in_reply}>"
                msg["References"] = f"<{clean_in_reply}>"

        # Plain text part
        text_content = draft.body_plain or ""
        part_text = MIMEText(text_content, "plain", "utf-8")
        msg.attach(part_text)

        # HTML part if provided
        if draft.body_html:
            part_html = MIMEText(draft.body_html, "html", "utf-8")
            msg.attach(part_html)

        raw_bytes = msg.as_bytes()
        return base64.urlsafe_b64encode(raw_bytes).decode("utf-8")

    def create_gmail_draft(self, account: ConnectedAccount, draft: EmailDraft) -> str:
        """Create draft on Gmail via Gmail REST API."""
        self.validate_scope_and_status(account)
        raw_b64 = self.build_mime_raw(account, draft)

        msg_body: Dict[str, Any] = {"raw": raw_b64}
        if draft.thread_id:
            msg_body["threadId"] = draft.thread_id

        payload = {"message": msg_body}
        access_token = self.client_service.get_valid_access_token(account)
        headers = {
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json"
        }
        url = f"{GMAIL_API_BASE}/drafts"

        with httpx.Client(timeout=25.0) as client:
            resp = client.post(url, headers=headers, json=payload)
            if resp.status_code not in (200, 201):
                logger.error(f"Gmail create draft failed ({resp.status_code}): {resp.text}")
                raise HTTPException(
                    status_code=resp.status_code,
                    detail=f"Gmail API failed to create draft: {resp.text}"
                )
            data = resp.json()
            return data.get("id")

    def update_gmail_draft(self, account: ConnectedAccount, draft: EmailDraft) -> str:
        """Update existing draft on Gmail."""
        if not draft.gmail_draft_id:
            return self.create_gmail_draft(account, draft)

        self.validate_scope_and_status(account)
        raw_b64 = self.build_mime_raw(account, draft)

        msg_body: Dict[str, Any] = {"raw": raw_b64}
        if draft.thread_id:
            msg_body["threadId"] = draft.thread_id

        payload = {"message": msg_body}
        access_token = self.client_service.get_valid_access_token(account)
        headers = {
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json"
        }
        url = f"{GMAIL_API_BASE}/drafts/{draft.gmail_draft_id}"

        with httpx.Client(timeout=25.0) as client:
            resp = client.put(url, headers=headers, json=payload)
            if resp.status_code not in (200, 201):
                logger.error(f"Gmail update draft failed ({resp.status_code}): {resp.text}")
                raise HTTPException(
                    status_code=resp.status_code,
                    detail=f"Gmail API failed to update draft: {resp.text}"
                )
            data = resp.json()
            return data.get("id")

    def delete_gmail_draft(self, account: ConnectedAccount, gmail_draft_id: str) -> None:
        """Delete draft on Gmail."""
        self.validate_scope_and_status(account)
        access_token = self.client_service.get_valid_access_token(account)
        headers = {"Authorization": f"Bearer {access_token}"}
        url = f"{GMAIL_API_BASE}/drafts/{gmail_draft_id}"

        with httpx.Client(timeout=25.0) as client:
            resp = client.delete(url, headers=headers)
            if resp.status_code not in (200, 204, 404):
                logger.warning(f"Gmail delete draft returned {resp.status_code}: {resp.text}")

    def send_email_via_gmail(self, account: ConnectedAccount, draft: EmailDraft) -> str:
        """Send email via Gmail REST API. Prioritizes drafts.send if gmail_draft_id is present."""
        self.validate_scope_and_status(account)
        raw_b64 = self.build_mime_raw(account, draft)
        access_token = self.client_service.get_valid_access_token(account)
        headers = {
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json"
        }

        # 1. If existing Gmail Draft is tracked, prioritize Gmail Drafts API (drafts.send)
        if draft.gmail_draft_id:
            draft_send_url = f"{GMAIL_API_BASE}/drafts/send"
            msg_obj: Dict[str, Any] = {"raw": raw_b64}
            if draft.thread_id:
                msg_obj["threadId"] = draft.thread_id
            payload = {
                "id": draft.gmail_draft_id,
                "message": msg_obj
            }
            with httpx.Client(timeout=30.0) as client:
                resp = client.post(draft_send_url, headers=headers, json=payload)
                if resp.status_code in (200, 201):
                    data = resp.json()
                    # drafts.send automatically converts the draft into a sent message and clears it from Gmail drafts
                    return data.get("id") or data.get("message", {}).get("id")
                elif resp.status_code != 404:
                    logger.error(f"Gmail drafts.send failed ({resp.status_code}): {resp.text}")
                    raise HTTPException(
                        status_code=resp.status_code,
                        detail=f"Gmail API failed to send draft: {resp.text}"
                    )
                # If 404, remote draft might have been deleted directly on Gmail; fallback to messages.send below

        # 2. Standard send via messages.send
        msg_payload: Dict[str, Any] = {"raw": raw_b64}
        if draft.thread_id:
            msg_payload["threadId"] = draft.thread_id

        url = f"{GMAIL_API_BASE}/messages/send"
        with httpx.Client(timeout=30.0) as client:
            resp = client.post(url, headers=headers, json=msg_payload)
            if resp.status_code not in (200, 201):
                logger.error(f"Gmail send email failed ({resp.status_code}): {resp.text}")
                raise HTTPException(
                    status_code=resp.status_code,
                    detail=f"Gmail API failed to send email: {resp.text}"
                )
            data = resp.json()
            sent_message_id = data.get("id")

            # Clean up remote Gmail draft if it was still dangling
            if draft.gmail_draft_id:
                try:
                    self.delete_gmail_draft(account, draft.gmail_draft_id)
                except Exception:
                    pass

            return sent_message_id
