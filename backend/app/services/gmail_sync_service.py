import base64
import json
import logging
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional, Tuple
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.connected_account import ConnectedAccount
from app.models.email import EmailMessage
from app.models.user import User
from app.models.analysis import EmailAnalysis
from app.repositories.connected_account_repository import ConnectedAccountRepository
from app.repositories.sync_state_repository import SyncStateRepository
from app.repositories.email_label_repository import EmailLabelRepository
from app.repositories.email_thread_repository import EmailThreadRepository
from app.repositories.email_repository import EmailRepository
from app.repositories.attachment_repository import AttachmentRepository
from app.repositories.audit_log_repository import AuditLogRepository
from app.schemas.sync import SyncSummaryResponse, SyncStatusResponse
from app.services.gmail_client_service import GmailClientService

logger = logging.getLogger("mailpulse.sync")

def decode_base64_url(data_str: str) -> str:
    if not data_str:
        return ""
    try:
        # Normalize padding
        padded = data_str + "=" * (-len(data_str) % 4)
        raw_bytes = base64.urlsafe_b64decode(padded)
        return raw_bytes.decode("utf-8", errors="replace")
    except Exception:
        return ""

def extract_body_and_attachments(payload: Dict[str, Any]) -> Tuple[str, str, List[Dict[str, Any]]]:
    """Recursively extract plain text, html body, and attachment metadata from Gmail payload."""
    body_plain = ""
    body_html = ""
    attachments = []

    def walk_parts(part: Dict[str, Any]):
        nonlocal body_plain, body_html, attachments
        mime_type = part.get("mimeType", "")
        filename = part.get("filename", "")
        body = part.get("body", {})

        # Attachment detected
        if filename:
            attachments.append({
                "filename": filename,
                "mime_type": mime_type,
                "gmail_attachment_id": body.get("attachmentId"),
                "size_bytes": body.get("size", 0),
            })
        else:
            # Body content
            data = body.get("data")
            if data:
                text_content = decode_base64_url(data)
                if mime_type == "text/plain" and not body_plain:
                    body_plain = text_content
                elif mime_type == "text/html" and not body_html:
                    body_html = text_content

        # Traverse nested parts
        for child in part.get("parts", []):
            walk_parts(child)

    walk_parts(payload)
    return body_plain, body_html, attachments


class GmailSyncService:
    def __init__(self, db: Session):
        self.db = db
        self.account_repo = ConnectedAccountRepository(db)
        self.sync_repo = SyncStateRepository(db)
        self.label_repo = EmailLabelRepository(db)
        self.thread_repo = EmailThreadRepository(db)
        self.email_repo = EmailRepository(db)
        self.attachment_repo = AttachmentRepository(db)
        self.audit_repo = AuditLogRepository(db)
        self.client_service = GmailClientService(db)

    def _validate_sync_account(self, account_id: int, user_id: int) -> ConnectedAccount:
        account = self.account_repo.get_by_id_and_user(account_id, user_id)
        if not account:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Connected account not found or access denied"
            )

        if not account.is_active or account.connection_status != "connected":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Account {account.email_address} is {account.connection_status}. Please reconnect first."
            )

        if not account.sync_enabled:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Sync is paused or disabled for {account.email_address}."
            )

        return account

    def _check_and_reset_stale_sync(self, state, account) -> None:
        """Reset sync state if it has been stuck in 'syncing' for more than 40 seconds."""
        if state.sync_status == "syncing":
            is_stale = False
            if state.updated_at:
                now_utc = datetime.now(timezone.utc)
                upd = state.updated_at
                if upd.tzinfo is None:
                    upd = upd.replace(tzinfo=timezone.utc)
                if (now_utc - upd).total_seconds() > 40:
                    is_stale = True
            else:
                is_stale = True

            if not is_stale:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"Sync is already in progress for account {account.email_address}."
                )
            logger.warning(f"Resetting stale syncing state for account {account.email_address}")
            state.sync_status = "idle"
            self.db.commit()
            self.db.refresh(state)

    def _auto_analyze_recent_messages(self, account: ConnectedAccount, user_id: int, limit: int = 15) -> None:
        """Automatically run AI intelligence on latest unanalyzed emails for this account."""
        try:
            if not self.db.query(User.ai_processing_enabled).filter(User.id == user_id).scalar():
                return
            from app.services.email_analysis_service import EmailAnalysisService
            ai_service = EmailAnalysisService(self.db)
            unanalyzed_msgs = (
                self.db.query(EmailMessage.id)
                .outerjoin(EmailAnalysis, EmailMessage.id == EmailAnalysis.email_message_id)
                .filter(
                    EmailMessage.connected_account_id == account.id,
                    EmailAnalysis.id == None
                )
                .order_by(EmailMessage.id.desc())
                .limit(limit)
                .all()
            )
            for (mid,) in unanalyzed_msgs:
                try:
                    ai_service.analyze_single_email(message_id=mid, user_id=user_id)
                except Exception as e:
                    logger.warning(f"Auto-analysis skipped for msg {mid}: {e}")
        except Exception as e:
            logger.warning(f"Auto-analysis batch error for {account.email_address}: {e}")

    def get_sync_status(self, account_id: int, user_id: int) -> SyncStatusResponse:
        account = self.account_repo.get_by_id_and_user(account_id, user_id)
        if not account:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Connected account not found or access denied"
            )
        state = self.sync_repo.create_or_get(account_id)
        return SyncStatusResponse.model_validate(state)

    def _sync_labels(self, account: ConnectedAccount) -> Dict[str, int]:
        """Fetch labels from Gmail and upsert to database."""
        labels_data = self.client_service.list_labels(account)
        label_map = {}  # gmail_label_id -> local_db_label_id
        for l in labels_data:
            gmail_lid = l.get("id")
            name = l.get("name", gmail_lid)
            label_type = l.get("type", "user").lower()
            color = l.get("color", {}).get("backgroundColor") if isinstance(l.get("color"), dict) else None
            record = self.label_repo.upsert_label(
                account_id=account.id,
                gmail_label_id=gmail_lid,
                name=name,
                label_type=label_type,
                color=color,
            )
            label_map[gmail_lid] = record.id
        return label_map

    def _process_gmail_message(
        self,
        account: ConnectedAccount,
        msg_data: Dict[str, Any],
        label_map: Dict[str, int],
    ) -> Tuple[bool, bool, int]:
        """Process a single full message object from Gmail. Returns (is_new_message, is_new_thread, attachment_count)."""
        gmail_mid = msg_data.get("id")
        gmail_tid = msg_data.get("threadId")
        snippet = msg_data.get("snippet", "")
        internal_date_ms = msg_data.get("internalDate")
        label_ids = msg_data.get("labelIds", [])

        # Parse internal date
        internal_date = None
        if internal_date_ms:
            try:
                internal_date = datetime.fromtimestamp(int(internal_date_ms) / 1000, tz=timezone.utc)
            except Exception:
                pass

        # Parse headers
        payload = msg_data.get("payload", {})
        headers_list = payload.get("headers", [])
        headers = {h.get("name", "").lower(): h.get("value", "") for h in headers_list}

        subject = headers.get("subject", "(No Subject)")
        sender = headers.get("from", "Unknown Sender")
        recipient = headers.get("to", "")
        cc = headers.get("cc", "")
        bcc = headers.get("bcc", "")

        # Extract body and attachments
        body_plain, body_html, attachments_meta = extract_body_and_attachments(payload)

        # Status flags from labels
        is_read = "UNREAD" not in label_ids
        is_starred = "STARRED" in label_ids
        is_trashed = "TRASH" in label_ids
        is_archived = "INBOX" not in label_ids and not is_trashed

        # 1. Upsert Thread
        thread = self.thread_repo.upsert_thread(
            account_id=account.id,
            gmail_thread_id=gmail_tid,
            subject=subject,
            snippet=snippet,
            last_message_date=internal_date,
            is_unread=not is_read,
            is_starred=is_starred,
        )

        # 2. Upsert Message
        msg, is_new_msg = self.email_repo.upsert_message(
            account_id=account.id,
            gmail_message_id=gmail_mid,
            thread_id=thread.id,
            sender=sender,
            recipient=recipient,
            cc=cc,
            bcc=bcc,
            subject=subject,
            snippet=snippet,
            body_plain=body_plain,
            body_html=body_html,
            internal_date=internal_date,
            is_read=is_read,
            is_starred=is_starred,
            is_archived=is_archived,
            is_trashed=is_trashed,
            has_attachments=bool(attachments_meta),
        )

        # 3. Associate labels
        mapped_label_ids = [label_map[lid] for lid in label_ids if lid in label_map]
        self.label_repo.set_message_labels(msg.id, mapped_label_ids)

        # 4. Save attachment metadata (if new message)
        if is_new_msg and attachments_meta:
            for att in attachments_meta:
                self.attachment_repo.create_attachment(
                    message_id=msg.id,
                    filename=att["filename"],
                    gmail_attachment_id=att.get("gmail_attachment_id"),
                    mime_type=att.get("mime_type"),
                    size_bytes=att.get("size_bytes", 0),
                )

        return is_new_msg, False, len(attachments_meta)

    def initial_sync(
        self,
        account_id: int,
        user_id: int,
        max_messages: int = 50,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> SyncSummaryResponse:
        account = self._validate_sync_account(account_id, user_id)
        state = self.sync_repo.create_or_get(account.id)

        self._check_and_reset_stale_sync(state, account)

        self.sync_repo.set_syncing(state)
        self.audit_repo.create(
            action="GMAIL_INITIAL_SYNC_STARTED",
            user_id=user_id,
            resource_type="connected_account",
            resource_id=str(account.id),
            ip_address=ip_address,
            user_agent=user_agent,
            details=json.dumps({"email": account.email_address, "max_messages": max_messages}),
        )

        try:
            # 1. Sync Labels
            label_map = self._sync_labels(account)

            # 2. Fetch list of recent messages
            list_res = self.client_service.list_messages(account, max_results=max_messages)
            messages_list = list_res.get("messages", [])

            synced_messages = 0
            synced_threads_set = set()
            total_attachments = 0
            highest_history_id = 0

            # 3. Fetch each message and process
            for m in messages_list:
                msg_id = m.get("id")
                try:
                    full_msg = self.client_service.get_message(account, msg_id)
                    h_id = full_msg.get("historyId")
                    if h_id and int(h_id) > highest_history_id:
                        highest_history_id = int(h_id)

                    is_new, _, att_count = self._process_gmail_message(account, full_msg, label_map)
                    synced_messages += 1
                    synced_threads_set.add(full_msg.get("threadId"))
                    total_attachments += att_count
                except Exception:
                    # Continue syncing remaining messages if one fails
                    logger.exception(
                        "Initial sync skipped a message after a processing error (account_id=%s)",
                        account.id,
                    )
                    continue

            # 4. Mark completed and store history_id cursor
            history_cursor = str(highest_history_id) if highest_history_id > 0 else None
            self.sync_repo.set_completed(state, history_id=history_cursor, added_count=synced_messages)

            self.audit_repo.create(
                action="GMAIL_INITIAL_SYNC_COMPLETED",
                user_id=user_id,
                resource_type="connected_account",
                resource_id=str(account.id),
                ip_address=ip_address,
                user_agent=user_agent,
                details=json.dumps({
                    "email": account.email_address,
                    "synced_messages": synced_messages,
                    "synced_threads": len(synced_threads_set),
                }),
            )

            # 5. Automatically trigger AI analysis on latest unanalyzed messages
            self._auto_analyze_recent_messages(account, user_id, limit=15)

            return SyncSummaryResponse(
                account_id=account.id,
                synced_messages=synced_messages,
                synced_threads=len(synced_threads_set),
                labels=len(label_map),
                attachments=total_attachments,
                status="completed",
            )
        except Exception as exc:
            err_msg = str(getattr(exc, "detail", str(exc)))
            self.sync_repo.set_error(state, err_msg)
            self.audit_repo.create(
                action="GMAIL_SYNC_FAILED",
                user_id=user_id,
                resource_type="connected_account",
                resource_id=str(account.id),
                ip_address=ip_address,
                user_agent=user_agent,
                details=json.dumps({"email": account.email_address, "error": err_msg}),
            )
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Gmail initial sync failed: {err_msg}"
            )

    def incremental_sync(
        self,
        account_id: int,
        user_id: int,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> SyncSummaryResponse:
        account = self._validate_sync_account(account_id, user_id)
        state = self.sync_repo.create_or_get(account.id)

        self._check_and_reset_stale_sync(state, account)

        # Fallback to initial sync if history_id does not exist
        if not state.history_id:
            return self.initial_sync(account_id, user_id, max_messages=50, ip_address=ip_address, user_agent=user_agent)

        self.sync_repo.set_syncing(state)
        self.audit_repo.create(
            action="GMAIL_SYNC_STARTED",
            user_id=user_id,
            resource_type="connected_account",
            resource_id=str(account.id),
            ip_address=ip_address,
            user_agent=user_agent,
            details=json.dumps({"email": account.email_address, "start_history_id": state.history_id}),
        )

        try:
            label_map = self._sync_labels(account)

            # Call Gmail History API
            try:
                hist_res = self.client_service.list_history(account, start_history_id=state.history_id)
            except ValueError as ve:
                if str(ve) == "HISTORY_EXPIRED":
                    # Cursor expired at Google, fallback to recent 50 sync
                    return self.initial_sync(account_id, user_id, max_messages=50, ip_address=ip_address, user_agent=user_agent)
                raise

            history_items = hist_res.get("history", [])
            new_history_id = hist_res.get("historyId", state.history_id)

            message_ids_to_update = set()
            for h in history_items:
                for ma in h.get("messagesAdded", []):
                    msg = ma.get("message")
                    if msg and msg.get("id"):
                        message_ids_to_update.add(msg.get("id"))
                for la in h.get("labelsAdded", []):
                    msg = la.get("message")
                    if msg and msg.get("id"):
                        message_ids_to_update.add(msg.get("id"))
                for lr in h.get("labelsRemoved", []):
                    msg = lr.get("message")
                    if msg and msg.get("id"):
                        message_ids_to_update.add(msg.get("id"))

            synced_count = 0
            synced_threads_set = set()
            total_attachments = 0

            for mid in message_ids_to_update:
                try:
                    full_msg = self.client_service.get_message(account, mid)
                    is_new, _, att_count = self._process_gmail_message(account, full_msg, label_map)
                    synced_count += 1
                    synced_threads_set.add(full_msg.get("threadId"))
                    total_attachments += att_count
                except Exception:
                    continue

            self.sync_repo.set_completed(state, history_id=str(new_history_id), added_count=synced_count)

            self.audit_repo.create(
                action="GMAIL_SYNC_COMPLETED",
                user_id=user_id,
                resource_type="connected_account",
                resource_id=str(account.id),
                ip_address=ip_address,
                user_agent=user_agent,
                details=json.dumps({
                    "email": account.email_address,
                    "updated_messages": synced_count,
                    "new_history_id": str(new_history_id),
                }),
            )

            # Auto-analyze latest unanalyzed messages with AI
            self._auto_analyze_recent_messages(account, user_id, limit=15)

            return SyncSummaryResponse(
                account_id=account.id,
                synced_messages=synced_count,
                synced_threads=len(synced_threads_set),
                labels=len(label_map),
                attachments=total_attachments,
                status="completed",
            )
        except Exception as exc:
            err_msg = str(getattr(exc, "detail", str(exc)))
            self.sync_repo.set_error(state, err_msg)
            self.audit_repo.create(
                action="GMAIL_SYNC_FAILED",
                user_id=user_id,
                resource_type="connected_account",
                resource_id=str(account.id),
                ip_address=ip_address,
                user_agent=user_agent,
                details=json.dumps({"email": account.email_address, "error": err_msg}),
            )
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Gmail incremental sync failed: {err_msg}"
            )
