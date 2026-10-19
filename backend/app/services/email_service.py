from typing import Optional, List
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.email import EmailMessage
from app.repositories.connected_account_repository import ConnectedAccountRepository
from app.repositories.email_repository import EmailRepository
from app.repositories.email_thread_repository import EmailThreadRepository
from app.repositories.email_label_repository import EmailLabelRepository
from app.repositories.attachment_repository import AttachmentRepository
from app.schemas.email import (
    EmailMessageListItemResponse,
    EmailMessageDetailResponse,
    EmailThreadResponse,
    EmailListPaginationResponse,
    EmailAttachmentResponse,
    EmailLabelResponse,
    parse_sender_info,
)

class EmailService:
    def __init__(self, db: Session):
        self.db = db
        self.account_repo = ConnectedAccountRepository(db)
        self.email_repo = EmailRepository(db)
        self.thread_repo = EmailThreadRepository(db)
        self.label_repo = EmailLabelRepository(db)
        self.attachment_repo = AttachmentRepository(db)

    def _to_list_item(self, msg: EmailMessage) -> EmailMessageListItemResponse:
        s_email, s_name = parse_sender_info(msg.sender)
        labels = [assoc.label.name for assoc in msg.message_labels if assoc.label]
        account_email = msg.connected_account.email_address if msg.connected_account else None

        primary_category = msg.analysis.primary_category if msg.analysis and msg.analysis.analysis_status == "completed" else None
        priority_level = msg.analysis.priority_level if msg.analysis and msg.analysis.analysis_status == "completed" else None

        return EmailMessageListItemResponse(
            id=msg.id,
            connected_account_id=msg.connected_account_id,
            thread_id=msg.thread_id,
            gmail_message_id=msg.gmail_message_id,
            sender=msg.sender,
            sender_email=s_email,
            sender_name=s_name,
            recipient=msg.recipient,
            subject=msg.subject,
            snippet=msg.snippet,
            internal_date=msg.internal_date,
            is_read=msg.is_read,
            is_starred=msg.is_starred,
            is_archived=msg.is_archived,
            is_trashed=msg.is_trashed,
            has_attachments=msg.has_attachments,
            labels=labels,
            account_email=account_email,
            primary_category=primary_category,
            priority_level=priority_level,
        )

    def get_emails(
        self,
        user_id: int,
        account_id: Optional[int] = None,
        label: Optional[str] = None,
        category: Optional[str] = None,
        is_read: Optional[bool] = None,
        is_starred: Optional[bool] = None,
        has_attachment: Optional[bool] = None,
        search: Optional[str] = None,
        page: int = 1,
        page_size: int = 25,
    ) -> EmailListPaginationResponse:
        # Validate account ownership if account_id is passed
        if account_id is not None:
            acc = self.account_repo.get_by_id_and_user(account_id, user_id)
            if not acc:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Connected account not found or access denied"
                )

        items, total = self.email_repo.list_emails(
            user_id=user_id,
            account_id=account_id,
            label=label,
            category=category,
            is_read=is_read,
            is_starred=is_starred,
            has_attachment=has_attachment,
            search=search,
            page=page,
            page_size=page_size,
        )

        serialized_items = [self._to_list_item(m) for m in items]
        return EmailListPaginationResponse(
            items=serialized_items,
            page=page,
            page_size=page_size,
            total=total,
        )

    def get_email_detail(self, message_id: int, user_id: int) -> EmailMessageDetailResponse:
        msg = self.email_repo.get_by_id(message_id)
        if not msg:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Email message not found"
            )

        if not msg.connected_account or msg.connected_account.user_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Email message not found or access denied"
            )

        s_email, s_name = parse_sender_info(msg.sender)
        account_email = msg.connected_account.email_address if msg.connected_account else None
        attachments = [EmailAttachmentResponse.model_validate(a) for a in msg.attachments]
        labels = [EmailLabelResponse.model_validate(assoc.label) for assoc in msg.message_labels if assoc.label]

        return EmailMessageDetailResponse(
            id=msg.id,
            connected_account_id=msg.connected_account_id,
            thread_id=msg.thread_id,
            gmail_message_id=msg.gmail_message_id,
            sender=msg.sender,
            sender_email=s_email,
            sender_name=s_name,
            recipient=msg.recipient,
            cc=msg.cc,
            bcc=msg.bcc,
            subject=msg.subject,
            snippet=msg.snippet,
            body_plain=msg.body_plain,
            body_html=msg.body_html,
            internal_date=msg.internal_date,
            is_read=msg.is_read,
            is_starred=msg.is_starred,
            is_archived=msg.is_archived,
            is_trashed=msg.is_trashed,
            has_attachments=msg.has_attachments,
            created_at=msg.created_at,
            updated_at=msg.updated_at,
            account_email=account_email,
            attachments=attachments,
            labels=labels,
        )

    def get_thread_detail(self, thread_id: int, user_id: int) -> EmailThreadResponse:
        thread = self.thread_repo.get_by_id(thread_id)
        if not thread:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Email thread not found"
            )

        # Ownership validation
        acc = self.account_repo.get_by_id_and_user(thread.connected_account_id, user_id)
        if not acc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Email thread not found or access denied"
            )

        # Get all messages in thread sorted by internal_date ascending
        messages = (
            self.db.query(EmailMessage)
            .filter(EmailMessage.thread_id == thread.id)
            .order_by(EmailMessage.internal_date.asc())
            .all()
        )

        serialized_messages = [self._to_list_item(m) for m in messages]
        return EmailThreadResponse(
            id=thread.id,
            connected_account_id=thread.connected_account_id,
            gmail_thread_id=thread.gmail_thread_id,
            subject=thread.subject,
            snippet=thread.snippet,
            last_message_date=thread.last_message_date,
            message_count=len(serialized_messages) or thread.message_count,
            is_unread=thread.is_unread,
            is_starred=thread.is_starred,
            messages=serialized_messages,
        )
