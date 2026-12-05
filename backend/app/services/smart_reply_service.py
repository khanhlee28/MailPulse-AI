import logging
from typing import Optional, List, Dict
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.email import EmailMessage, EmailDraft
from app.models.connected_account import ConnectedAccount
from app.services.beta_service import require_ai_processing_enabled
from app.repositories.email_repository import EmailRepository
from app.repositories.persona_repository import PersonaRepository
from app.repositories.draft_repository import DraftRepository
from app.repositories.audit_log_repository import AuditLogRepository
from app.repositories.connected_account_repository import ConnectedAccountRepository
from app.schemas.smart_reply import (
    SmartReplyRequest,
    SmartReplyResponse,
    ReplyActionRequest,
    ReplyAllActionRequest,
    ForwardActionRequest,
    ComposeAiRequest
)
from app.services.ai_provider import get_ai_provider

logger = logging.getLogger("mailpulse.smart_reply")

class SmartReplyService:
    def __init__(self):
        self.persona_repo = PersonaRepository()
        self.draft_repo = DraftRepository()
        self.audit_repo = AuditLogRepository()

    def _get_email_and_verify(self, db: Session, message_id: str, user_id: int) -> EmailMessage:
        message = EmailRepository(db).get_by_id_and_user(message_id, user_id)
        if not message:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Email message with ID '{message_id}' not found or access denied."
            )
        return message

    def _get_thread_context_summary(self, db: Session, message: EmailMessage) -> str:
        """Gathers a concise thread summary without sending massive payload."""
        context_parts = []
        if message.analysis and message.analysis.summary:
            context_parts.append(f"AI Email Summary: {message.analysis.summary}")
        if message.thread and message.thread.messages:
            prev_msgs = [m for m in message.thread.messages if m.id != message.id][-2:]
            for pm in prev_msgs:
                clean_body = (pm.body_plain or pm.snippet or "")[:300]
                context_parts.append(f"Previous [{pm.from_address}]: {clean_body}")
        return "\n".join(context_parts)

    def generate_smart_reply(
        self,
        db: Session,
        user_id: int,
        message_id: str,
        req: SmartReplyRequest,
        client_ip: Optional[str] = None
    ) -> SmartReplyResponse:
        require_ai_processing_enabled(db, user_id)
        message = self._get_email_and_verify(db, message_id, user_id)

        # Resolve persona
        persona = None
        if req.persona_id:
            persona = self.persona_repo.get_by_id_and_user(db, req.persona_id, user_id)
        if not persona:
            persona = self.persona_repo.get_default_by_user(db, user_id)

        persona_tone = persona.tone if persona else "professional"
        persona_style = {
            "greeting_style": persona.greeting_style if persona else None,
            "closing_style": persona.closing_style if persona else None,
        } if persona else None

        thread_context = self._get_thread_context_summary(db, message)
        ai_provider = get_ai_provider()

        reply_output = ai_provider.generate_reply(
            subject=message.subject or "",
            sender=message.from_address or "",
            body_text=message.body_plain or message.snippet or "",
            thread_context=thread_context,
            user_intent=req.intent,
            persona_tone=persona_tone,
            persona_style=persona_style,
            preferred_language=req.language or "vi"
        )

        self.audit_repo.create_log(
            db,
            user_id=user_id,
            action="SMART_REPLY_GENERATED",
            resource_type="email_message",
            resource_id=message.id,
            ip_address=client_ip,
            details=f"Generated reply with tone '{reply_output.tone}', warnings count: {len(reply_output.warnings)}"
        )

        return reply_output

    def generate_compose_draft(
        self,
        db: Session,
        user_id: int,
        req: ComposeAiRequest,
        client_ip: Optional[str] = None
    ) -> SmartReplyResponse:
        require_ai_processing_enabled(db, user_id)
        persona = None
        if req.persona_id:
            persona = self.persona_repo.get_by_id_and_user(db, req.persona_id, user_id)
        if not persona:
            persona = self.persona_repo.get_default_by_user(db, user_id)

        persona_tone = persona.tone if persona else "professional"
        persona_style = {
            "greeting_style": persona.greeting_style if persona else None,
            "closing_style": persona.closing_style if persona else None,
        } if persona else None

        ai_provider = get_ai_provider()
        output = ai_provider.generate_compose(
            intent=req.intent,
            subject=req.subject,
            recipient=req.recipient,
            persona_tone=persona_tone,
            persona_style=persona_style,
            preferred_language=req.language or "vi"
        )

        self.audit_repo.create_log(
            db,
            user_id=user_id,
            action="AI_COMPOSE_GENERATED",
            resource_type="email_draft",
            resource_id="compose_new",
            ip_address=client_ip,
            details=f"Generated draft with tone '{output.tone}', intent length: {len(req.intent)}"
        )

        return output

    def prepare_reply(
        self,
        db: Session,
        user_id: int,
        message_id: str,
        req: ReplyActionRequest,
        client_ip: Optional[str] = None
    ) -> EmailDraft:
        message = self._get_email_and_verify(db, message_id, user_id)
        smart_reply = self.generate_smart_reply(
            db, user_id, message_id,
            SmartReplyRequest(intent=req.intent, persona_id=req.persona_id, language=req.language),
            client_ip=client_ip
        )

        draft = EmailDraft(
            connected_account_id=message.connected_account_id,
            to_recipients=message.from_address or "",
            cc_recipients=None,
            bcc_recipients=None,
            subject=smart_reply.subject,
            body_plain=smart_reply.body,
            in_reply_to_message_id=message.gmail_message_id or message.id,
            thread_id=message.thread.gmail_thread_id if message.thread else None,
            status="local_draft",
            source="reply",
            persona_id=req.persona_id,
            ai_generated=True,
        )
        created = self.draft_repo.create(db, draft)
        self.audit_repo.create_log(
            db,
            user_id=user_id,
            action="DRAFT_CREATED",
            resource_type="email_draft",
            resource_id=str(created.id),
            ip_address=client_ip,
            details=f"Created reply draft for message {message.id}"
        )
        return created

    def prepare_reply_all(
        self,
        db: Session,
        user_id: int,
        message_id: str,
        req: ReplyAllActionRequest,
        client_ip: Optional[str] = None
    ) -> EmailDraft:
        message = self._get_email_and_verify(db, message_id, user_id)
        smart_reply = self.generate_smart_reply(
            db, user_id, message_id,
            SmartReplyRequest(intent=req.intent, persona_id=req.persona_id, language=req.language),
            client_ip=client_ip
        )

        # Collect user's own email addresses to exclude from CC
        import email.utils
        user_accounts = ConnectedAccountRepository(db).get_by_user(user_id)
        user_emails = {acc.email_address.strip().lower() for acc in user_accounts if acc.email_address}

        # Original sender goes to To
        to_email = message.from_address or ""
        _, sender_pure_email = email.utils.parseaddr(to_email)
        sender_pure_lower = sender_pure_email.strip().lower() if sender_pure_email else to_email.strip().lower()

        # Original To and CC recipients go to CC, excluding user's own emails and sender
        cc_candidates = []
        raw_recipients = f"{message.to_addresses or ''}, {message.cc_addresses or ''}".split(",")
        seen_pure_emails = set()
        if sender_pure_lower:
            seen_pure_emails.add(sender_pure_lower)

        for addr in raw_recipients:
            addr_clean = addr.strip()
            if not addr_clean:
                continue
            _, pure_email = email.utils.parseaddr(addr_clean)
            pure_lower = pure_email.strip().lower() if pure_email else addr_clean.lower()
            if pure_lower and pure_lower not in user_emails and pure_lower not in seen_pure_emails:
                seen_pure_emails.add(pure_lower)
                cc_candidates.append(addr_clean)

        cc_str = ", ".join(cc_candidates) if cc_candidates else None

        draft = EmailDraft(
            connected_account_id=message.connected_account_id,
            to_recipients=to_email,
            cc_recipients=cc_str,
            bcc_recipients=None,
            subject=smart_reply.subject,
            body_plain=smart_reply.body,
            in_reply_to_message_id=message.gmail_message_id or message.id,
            thread_id=message.thread.gmail_thread_id if message.thread else None,
            status="local_draft",
            source="reply_all",
            persona_id=req.persona_id,
            ai_generated=True,
        )
        created = self.draft_repo.create(db, draft)
        self.audit_repo.create_log(
            db,
            user_id=user_id,
            action="DRAFT_CREATED",
            resource_type="email_draft",
            resource_id=str(created.id),
            ip_address=client_ip,
            details=f"Created reply-all draft for message {message.id}"
        )
        return created

    def prepare_forward(
        self,
        db: Session,
        user_id: int,
        message_id: str,
        req: ForwardActionRequest,
        client_ip: Optional[str] = None
    ) -> EmailDraft:
        message = self._get_email_and_verify(db, message_id, user_id)

        clean_subj = message.subject or "No Subject"
        if not clean_subj.lower().startswith("fwd:"):
            forward_subject = f"Fwd: {clean_subj}"
        else:
            forward_subject = clean_subj

        fwd_header = (
            f"\n\n---------- Forwarded message ---------\n"
            f"From: {message.from_address}\n"
            f"Date: {message.received_at}\n"
            f"Subject: {message.subject}\n"
            f"To: {message.to_addresses}\n\n"
            f"{message.body_plain or message.snippet or ''}"
        )

        initial_body = f"{req.intent or ''}{fwd_header}"

        draft = EmailDraft(
            connected_account_id=message.connected_account_id,
            to_recipients=req.to_recipients.strip(),
            cc_recipients=None,
            bcc_recipients=None,
            subject=forward_subject,
            body_plain=initial_body,
            in_reply_to_message_id=None,
            thread_id=None,
            status="local_draft",
            source="forward",
            persona_id=req.persona_id,
            ai_generated=False,
        )
        created = self.draft_repo.create(db, draft)
        self.audit_repo.create_log(
            db,
            user_id=user_id,
            action="DRAFT_CREATED",
            resource_type="email_draft",
            resource_id=str(created.id),
            ip_address=client_ip,
            details=f"Created forward draft for message {message.id}"
        )
        return created
