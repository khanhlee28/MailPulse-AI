from datetime import datetime, timezone
import logging
from typing import List, Optional, Tuple
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.email import EmailDraft
from app.models.connected_account import ConnectedAccount
from app.repositories.draft_repository import DraftRepository
from app.repositories.connected_account_repository import ConnectedAccountRepository
from app.repositories.audit_log_repository import AuditLogRepository
from app.schemas.draft import DraftCreateRequest, DraftUpdateRequest, DraftResponse, SendEmailResponse
from app.services.gmail_compose_service import GmailComposeService, GmailSendOutcomeUnknown

logger = logging.getLogger("mailpulse.draft")

class DraftService:
    def __init__(self):
        self.draft_repo = DraftRepository()
        self.audit_repo = AuditLogRepository()

    def _get_draft_and_verify(self, db: Session, draft_id: int, user_id: int) -> Tuple[EmailDraft, ConnectedAccount]:
        draft = self.draft_repo.get_by_id_and_user(db, draft_id, user_id)
        if not draft:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Draft with ID {draft_id} not found or access denied."
            )
        account = draft.connected_account
        if not account or account.user_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied to connected account associated with this draft."
            )
        return draft, account

    def create_draft(self, db: Session, user_id: int, req: DraftCreateRequest, client_ip: Optional[str] = None) -> EmailDraft:
        account = ConnectedAccountRepository(db).get_by_id(req.connected_account_id)
        if not account or account.user_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Connected account with ID {req.connected_account_id} not found or not owned by user."
            )

        compose_svc = GmailComposeService(db)
        compose_svc.validate_headers(req.subject, req.to_recipients, req.cc_recipients, req.bcc_recipients)

        draft = EmailDraft(
            connected_account_id=req.connected_account_id,
            to_recipients=req.to_recipients.strip(),
            cc_recipients=req.cc_recipients.strip() if req.cc_recipients else None,
            bcc_recipients=req.bcc_recipients.strip() if req.bcc_recipients else None,
            subject=req.subject.strip(),
            body_plain=req.body_plain or "",
            body_html=req.body_html,
            in_reply_to_message_id=req.in_reply_to_message_id,
            thread_id=req.thread_id,
            status="local_draft",
            source=req.source or "compose",
            persona_id=req.persona_id,
            ai_generated=req.ai_generated,
        )
        created = self.draft_repo.create(db, draft)
        self.audit_repo.create_log(
            db,
            user_id=user_id,
            action="DRAFT_CREATED",
            resource_type="email_draft",
            resource_id=str(created.id),
            ip_address=client_ip,
            details=f"Created local draft ID {created.id}"
        )
        return created

    def get_draft(self, db: Session, draft_id: int, user_id: int) -> EmailDraft:
        draft, _ = self._get_draft_and_verify(db, draft_id, user_id)
        return draft

    def list_drafts(
        self,
        db: Session,
        user_id: int,
        status_filter: Optional[str] = None,
        limit: int = 50,
        offset: int = 0
    ) -> Tuple[int, List[EmailDraft]]:
        total = self.draft_repo.count_by_user(db, user_id, status=status_filter)
        drafts = self.draft_repo.list_by_user(db, user_id, status=status_filter, limit=limit, offset=offset)
        return total, drafts

    def update_draft(self, db: Session, draft_id: int, user_id: int, req: DraftUpdateRequest, client_ip: Optional[str] = None) -> EmailDraft:
        draft, account = self._get_draft_and_verify(db, draft_id, user_id)

        compose_svc = GmailComposeService(db)
        compose_svc.validate_headers(
            req.subject if req.subject is not None else draft.subject,
            req.to_recipients if req.to_recipients is not None else draft.to_recipients,
            req.cc_recipients if req.cc_recipients is not None else draft.cc_recipients,
            req.bcc_recipients if req.bcc_recipients is not None else draft.bcc_recipients
        )

        if req.to_recipients is not None:
            draft.to_recipients = req.to_recipients.strip()
        if req.cc_recipients is not None:
            draft.cc_recipients = req.cc_recipients.strip() if req.cc_recipients else None
        if req.bcc_recipients is not None:
            draft.bcc_recipients = req.bcc_recipients.strip() if req.bcc_recipients else None
        if req.subject is not None:
            draft.subject = req.subject.strip()
        if req.body_plain is not None:
            draft.body_plain = req.body_plain
        if req.body_html is not None:
            draft.body_html = req.body_html
        if req.persona_id is not None:
            draft.persona_id = req.persona_id

        updated = self.draft_repo.update(db, draft)

        # If already synced as a Gmail draft, update it remotely as well
        if updated.gmail_draft_id and account.is_active and account.connection_status == "connected":
            try:
                compose_svc.update_gmail_draft(account, updated)
            except Exception as e:
                logger.warning(f"Could not update remote Gmail draft {updated.gmail_draft_id}: {e}")

        self.audit_repo.create_log(
            db,
            user_id=user_id,
            action="DRAFT_UPDATED",
            resource_type="email_draft",
            resource_id=str(updated.id),
            ip_address=client_ip,
            details=f"Updated draft ID {updated.id}"
        )
        return updated

    def delete_draft(self, db: Session, draft_id: int, user_id: int, client_ip: Optional[str] = None) -> None:
        draft, account = self._get_draft_and_verify(db, draft_id, user_id)

        # Clean up remote Gmail draft if it exists
        if draft.gmail_draft_id and account.is_active and account.connection_status == "connected":
            try:
                compose_svc = GmailComposeService(db)
                compose_svc.delete_gmail_draft(account, draft.gmail_draft_id)
            except Exception as e:
                logger.warning(f"Failed deleting remote Gmail draft: {e}")

        self.draft_repo.delete(db, draft)
        self.audit_repo.create_log(
            db,
            user_id=user_id,
            action="DRAFT_UPDATED",
            resource_type="email_draft",
            resource_id=str(draft_id),
            ip_address=client_ip,
            details=f"Deleted draft ID {draft_id}"
        )

    def save_to_gmail(self, db: Session, draft_id: int, user_id: int, client_ip: Optional[str] = None) -> EmailDraft:
        draft, account = self._get_draft_and_verify(db, draft_id, user_id)

        compose_svc = GmailComposeService(db)
        compose_svc.validate_scope_and_status(account)

        if draft.gmail_draft_id:
            gmail_draft_id = compose_svc.update_gmail_draft(account, draft)
        else:
            gmail_draft_id = compose_svc.create_gmail_draft(account, draft)

        draft.gmail_draft_id = gmail_draft_id
        draft.status = "gmail_draft"
        updated = self.draft_repo.update(db, draft)

        self.audit_repo.create_log(
            db,
            user_id=user_id,
            action="DRAFT_SAVED_TO_GMAIL",
            resource_type="email_draft",
            resource_id=str(updated.id),
            ip_address=client_ip,
            details=f"Draft saved to Gmail with ID {gmail_draft_id}"
        )
        return updated

    def send_draft(
        self,
        db: Session,
        draft_id: int,
        user_id: int,
        confirm_send: bool,
        client_ip: Optional[str] = None
    ) -> SendEmailResponse:
        # Mandatory Send Confirmation check
        if not confirm_send:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Send confirmation required. Please confirm before sending email."
            )

        draft, account = self._get_draft_and_verify(db, draft_id, user_id)

        # Idempotent Send check - prevent double send
        if draft.status == "sent":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This email draft has already been sent."
            )
        if draft.status == "delivery_unknown":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "GMAIL_SEND_OUTCOME_UNKNOWN",
                    "message": "A previous send result is unknown. Check Gmail Sent before creating or sending another draft.",
                },
            )

        # Recipient and Subject validation
        if not draft.to_recipients or not draft.to_recipients.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Recipient (To) address is required to send email."
            )
        if not draft.subject or not draft.subject.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Subject is required to send email."
            )

        compose_svc = GmailComposeService(db)
        compose_svc.validate_scope_and_status(account)

        # Idempotent Send check & race condition lock
        # Atomically transition from non-sent/non-sending state to 'sending'
        rows_affected = db.query(EmailDraft).filter(
            EmailDraft.id == draft.id,
            EmailDraft.status.notin_(["sent", "sending", "delivery_unknown"])
        ).update({"status": "sending"}, synchronize_session=False)
        db.commit()

        if rows_affected == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Bản nháp này đã được gửi hoặc đang trong tiến trình xử lý gửi."
            )

        # Refresh draft object after atomic update
        db.refresh(draft)

        self.audit_repo.create_log(
            db,
            user_id=user_id,
            action="EMAIL_SEND_CONFIRMED",
            resource_type="email_draft",
            resource_id=str(draft.id),
            ip_address=client_ip,
            details=f"User confirmed sending draft ID {draft.id}"
        )

        try:
            sent_message_id = compose_svc.send_email_via_gmail(account, draft)
            now = datetime.now(timezone.utc)
            draft.status = "sent"
            draft.sent_message_id = sent_message_id
            draft.sent_at = now
            self.draft_repo.update(db, draft)

            self.audit_repo.create_log(
                db,
                user_id=user_id,
                action="EMAIL_SENT",
                resource_type="email_draft",
                resource_id=str(draft.id),
                ip_address=client_ip,
                details=f"Email sent successfully via Gmail API. Gmail Message ID: {sent_message_id}"
            )

            return SendEmailResponse(
                message="Email sent successfully.",
                sent_message_id=sent_message_id,
                sent_at=now,
                status="sent"
            )
        except Exception as e:
            outcome_unknown = isinstance(e, GmailSendOutcomeUnknown)
            draft.status = "delivery_unknown" if outcome_unknown else "failed"
            self.draft_repo.update(db, draft)
            error_detail = e.detail if isinstance(e, HTTPException) else str(e)
            if isinstance(error_detail, dict):
                error_detail = error_detail.get("message", str(error_detail))
            self.audit_repo.create_log(
                db,
                user_id=user_id,
                action="EMAIL_SEND_OUTCOME_UNKNOWN" if outcome_unknown else "EMAIL_SEND_FAILED",
                resource_type="email_draft",
                resource_id=str(draft.id),
                ip_address=client_ip,
                details=(
                    f"Email send {'outcome unknown' if outcome_unknown else 'failed'}: "
                    f"{type(e).__name__} - {str(error_detail)[:200]}"
                )
            )
            if outcome_unknown:
                raise
            if isinstance(e, HTTPException):
                raise e
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Lỗi khi gửi email qua Gmail: {str(e)}"
            )
