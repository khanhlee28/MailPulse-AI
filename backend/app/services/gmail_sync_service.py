import base64
import json
import logging
from datetime import datetime, timedelta, timezone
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

    def _claim_sync(self, state, account) -> None:
        stale_before = datetime.now(timezone.utc) - timedelta(minutes=30)
        if not self.sync_repo.try_set_syncing(state, stale_before):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Sync is already in progress for account {account.email_address}."
            )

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
    ) -> Tuple[bool, int, int]:
        """Process a single Gmail message and return (is_new_message, thread_id, attachment_count)."""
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

        return is_new_msg, thread.id, len(attachments_meta)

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

        self._claim_sync(state, account)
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
            profile = self.client_service.get_profile(account)
            history_cursor = profile.get("historyId")
            if not history_cursor:
                raise RuntimeError("Gmail profile response did not include a historyId.")

            # 1. Sync Labels
            label_map = self._sync_labels(account)

            # 2. Fetch list of recent messages
            list_res = self.client_service.list_messages(account, max_results=max_messages)
            messages_list = list_res.get("messages", [])

            synced_messages = 0
            synced_threads_set = set()
            total_attachments = 0
            thread_ids = set()

            # 3. Fetch each message and process
            for m in messages_list:
                msg_id = m.get("id")
                if not msg_id:
                    raise RuntimeError("Gmail returned a message without an ID.")
                try:
                    full_msg = self.client_service.get_message(account, msg_id)
                    _, thread_id, att_count = self._process_gmail_message(account, full_msg, label_map)
                    synced_messages += 1
                    synced_threads_set.add(full_msg.get("threadId"))
                    thread_ids.add(thread_id)
                    total_attachments += att_count
                except HTTPException as exc:
                    if exc.status_code == status.HTTP_404_NOT_FOUND:
                        continue
                    logger.exception(
                        "Initial sync failed to fetch or process a message (account_id=%s)",
                        account.id,
                    )
                    raise
                except Exception:
                    logger.exception(
                        "Initial sync failed to process a message (account_id=%s)",
                        account.id,
                    )
                    raise

            # The profile cursor predates the message listing, so later changes remain visible to history sync.
            self.thread_repo.recompute_aggregates(thread_ids)
            self.sync_repo.set_completed(
                state,
                history_id=str(history_cursor),
                total_count=self.email_repo.count_by_account(account.id),
            )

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
                    "history_id": str(history_cursor),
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

    def _full_mailbox_resync(
        self,
        account: ConnectedAccount,
        state,
        user_id: int,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> SyncSummaryResponse:
        profile = self.client_service.get_profile(account)
        history_cursor = profile.get("historyId")
        if not history_cursor:
            raise RuntimeError("Gmail profile response did not include a historyId.")

        label_map = self._sync_labels(account)
        retained_gmail_ids = set()
        thread_ids = set()
        synced_threads_set = set()
        synced_messages = 0
        total_attachments = 0
        page_token = None
        seen_page_tokens = set()

        while True:
            page = self.client_service.list_messages(
                account,
                max_results=500,
                page_token=page_token,
                include_spam_trash=True,
            )
            for item in page.get("messages", []):
                message_id = item.get("id")
                if not message_id:
                    raise RuntimeError("Gmail returned a message without an ID during full resync.")
                if message_id in retained_gmail_ids:
                    continue
                try:
                    full_message = self.client_service.get_message(account, message_id)
                except HTTPException as exc:
                    if exc.status_code == status.HTTP_404_NOT_FOUND:
                        continue
                    raise
                _, thread_id, attachment_count = self._process_gmail_message(
                    account,
                    full_message,
                    label_map,
                )
                retained_gmail_ids.add(message_id)
                thread_ids.add(thread_id)
                synced_threads_set.add(full_message.get("threadId"))
                synced_messages += 1
                total_attachments += attachment_count
                if synced_messages % 10 == 0:
                    self.sync_repo.touch_syncing(state)

            next_page_token = page.get("nextPageToken")
            if not next_page_token:
                break
            if next_page_token in seen_page_tokens:
                raise RuntimeError("Gmail mailbox pagination returned a repeated page token.")
            seen_page_tokens.add(next_page_token)
            page_token = next_page_token
            self.sync_repo.touch_syncing(state)

        thread_ids.update(
            self.email_repo.reconcile_account_messages(account.id, retained_gmail_ids)
        )
        self.thread_repo.recompute_aggregates(thread_ids)
        self.sync_repo.set_completed(
            state,
            history_id=str(history_cursor),
            total_count=self.email_repo.count_by_account(account.id),
        )
        self.audit_repo.create(
            action="GMAIL_FULL_RESYNC_COMPLETED",
            user_id=user_id,
            resource_type="connected_account",
            resource_id=str(account.id),
            ip_address=ip_address,
            user_agent=user_agent,
            details=json.dumps({
                "email": account.email_address,
                "synced_messages": synced_messages,
                "synced_threads": len(synced_threads_set),
                "history_id": str(history_cursor),
            }),
        )
        self._auto_analyze_recent_messages(account, user_id, limit=15)
        return SyncSummaryResponse(
            account_id=account.id,
            synced_messages=synced_messages,
            synced_threads=len(synced_threads_set),
            labels=len(label_map),
            attachments=total_attachments,
            status="completed",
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

        # Fallback to initial sync if history_id does not exist
        if not state.history_id:
            return self.initial_sync(account_id, user_id, max_messages=50, ip_address=ip_address, user_agent=user_agent)

        self._claim_sync(state, account)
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

            history_items = []
            page_token = None
            seen_page_tokens = set()
            new_history_id = state.history_id
            while True:
                try:
                    hist_res = self.client_service.list_history(
                        account,
                        start_history_id=state.history_id,
                        page_token=page_token,
                    )
                except ValueError as exc:
                    if str(exc) == "HISTORY_EXPIRED":
                        return self._full_mailbox_resync(
                            account,
                            state,
                            user_id,
                            ip_address=ip_address,
                            user_agent=user_agent,
                        )
                    raise

                history_items.extend(hist_res.get("history", []))
                new_history_id = hist_res.get("historyId") or new_history_id
                next_page_token = hist_res.get("nextPageToken")
                if not next_page_token:
                    break
                if next_page_token in seen_page_tokens:
                    raise RuntimeError("Gmail history pagination returned a repeated page token.")
                seen_page_tokens.add(next_page_token)
                page_token = next_page_token

            message_ids_to_update = set()
            message_ids_deleted = set()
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
                for md in h.get("messagesDeleted", []):
                    msg = md.get("message")
                    if msg and msg.get("id"):
                        message_ids_deleted.add(msg.get("id"))

            synced_count = 0
            synced_threads_set = set()
            total_attachments = 0
            thread_ids = set()

            for mid in message_ids_to_update - message_ids_deleted:
                try:
                    full_msg = self.client_service.get_message(account, mid)
                    _, thread_id, att_count = self._process_gmail_message(account, full_msg, label_map)
                    synced_count += 1
                    synced_threads_set.add(full_msg.get("threadId"))
                    thread_ids.add(thread_id)
                    total_attachments += att_count
                    if synced_count % 10 == 0:
                        self.sync_repo.touch_syncing(state)
                except HTTPException as exc:
                    if exc.status_code == status.HTTP_404_NOT_FOUND:
                        message_ids_deleted.add(mid)
                        continue
                    raise

            for message_id in message_ids_deleted:
                deleted_thread_id = self.email_repo.delete_by_gmail_id(account.id, message_id)
                if deleted_thread_id is not None:
                    thread_ids.add(deleted_thread_id)

            self.thread_repo.recompute_aggregates(thread_ids)
            self.sync_repo.set_completed(
                state,
                history_id=str(new_history_id),
                total_count=self.email_repo.count_by_account(account.id),
            )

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
