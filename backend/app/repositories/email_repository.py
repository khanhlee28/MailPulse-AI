from datetime import datetime
from typing import List, Optional, Tuple, Dict, Any
from sqlalchemy import or_, and_, desc
from sqlalchemy.orm import Session, joinedload
from app.models.connected_account import ConnectedAccount
from app.models.email import EmailMessage, EmailLabel, EmailMessageLabel

class EmailRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, message_id: int) -> Optional[EmailMessage]:
        return (
            self.db.query(EmailMessage)
            .options(
                joinedload(EmailMessage.connected_account),
                joinedload(EmailMessage.attachments),
                joinedload(EmailMessage.message_labels).joinedload(EmailMessageLabel.label),
            )
            .filter(EmailMessage.id == message_id)
            .first()
        )

    def get_by_id_and_user(self, message_id: int, user_id: int) -> Optional[EmailMessage]:
        return (
            self.db.query(EmailMessage)
            .join(ConnectedAccount, ConnectedAccount.id == EmailMessage.connected_account_id)
            .options(
                joinedload(EmailMessage.connected_account),
                joinedload(EmailMessage.attachments),
                joinedload(EmailMessage.message_labels).joinedload(EmailMessageLabel.label),
                joinedload(EmailMessage.analysis),
            )
            .filter(
                EmailMessage.id == message_id,
                ConnectedAccount.user_id == user_id
            )
            .first()
        )

    def get_by_account_and_gmail_id(self, account_id: int, gmail_message_id: str) -> Optional[EmailMessage]:
        return self.db.query(EmailMessage).filter(
            EmailMessage.connected_account_id == account_id,
            EmailMessage.gmail_message_id == gmail_message_id
        ).first()

    def reconcile_account_messages(self, account_id: int, retained_gmail_ids: set[str]) -> set[int]:
        """Delete cached messages absent from a completed Gmail mailbox scan."""
        messages = self.db.query(EmailMessage).filter(
            EmailMessage.connected_account_id == account_id
        ).all()
        stale_messages = [
            message for message in messages
            if message.gmail_message_id not in retained_gmail_ids
        ]
        affected_thread_ids = {
            message.thread_id for message in stale_messages if message.thread_id is not None
        }
        for message in stale_messages:
            self.db.delete(message)
        if stale_messages:
            self.db.commit()
        return affected_thread_ids

    def delete_by_gmail_id(self, account_id: int, gmail_message_id: str) -> Optional[int]:
        message = self.get_by_account_and_gmail_id(account_id, gmail_message_id)
        if not message:
            return None
        thread_id = message.thread_id
        self.db.delete(message)
        self.db.commit()
        return thread_id

    def count_by_account(self, account_id: int) -> int:
        return self.db.query(EmailMessage.id).filter(
            EmailMessage.connected_account_id == account_id
        ).count()

    def upsert_message(
        self,
        account_id: int,
        gmail_message_id: str,
        thread_id: Optional[int],
        sender: str,
        recipient: Optional[str] = None,
        cc: Optional[str] = None,
        bcc: Optional[str] = None,
        subject: Optional[str] = None,
        snippet: Optional[str] = None,
        body_plain: Optional[str] = None,
        body_html: Optional[str] = None,
        internal_date: Optional[datetime] = None,
        is_read: bool = False,
        is_starred: bool = False,
        is_archived: bool = False,
        is_trashed: bool = False,
        has_attachments: bool = False,
    ) -> Tuple[EmailMessage, bool]:
        """Upsert message: returns (message, is_new)."""
        msg = self.get_by_account_and_gmail_id(account_id, gmail_message_id)
        is_new = False
        if msg:
            if thread_id is not None:
                msg.thread_id = thread_id
            msg.sender = sender
            msg.recipient = recipient
            msg.cc = cc
            msg.bcc = bcc
            msg.subject = subject
            msg.snippet = snippet
            if body_plain:
                msg.body_plain = body_plain
            if body_html:
                msg.body_html = body_html
            if internal_date:
                msg.internal_date = internal_date
            msg.is_read = is_read
            msg.is_starred = is_starred
            msg.is_archived = is_archived
            msg.is_trashed = is_trashed
            msg.has_attachments = has_attachments
        else:
            is_new = True
            msg = EmailMessage(
                connected_account_id=account_id,
                gmail_message_id=gmail_message_id,
                thread_id=thread_id,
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
                has_attachments=has_attachments,
            )
            self.db.add(msg)

        self.db.commit()
        self.db.refresh(msg)
        return msg, is_new

    def list_emails(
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
    ) -> Tuple[List[EmailMessage], int]:
        query = (
            self.db.query(EmailMessage)
            .join(ConnectedAccount, ConnectedAccount.id == EmailMessage.connected_account_id)
            .filter(ConnectedAccount.user_id == user_id)
        )

        if account_id is not None:
            query = query.filter(EmailMessage.connected_account_id == account_id)

        if is_read is not None:
            query = query.filter(EmailMessage.is_read == is_read)

        if is_starred is not None:
            query = query.filter(EmailMessage.is_starred == is_starred)

        if has_attachment is not None:
            query = query.filter(EmailMessage.has_attachments == has_attachment)

        if category and category.strip():
            from app.models.analysis import EmailAnalysis
            query = query.join(
                EmailAnalysis, EmailAnalysis.email_message_id == EmailMessage.id
            ).filter(
                EmailAnalysis.primary_category == category.strip().upper(),
                EmailAnalysis.analysis_status == "completed"
            )

        if label:
            query = query.filter(
                EmailMessage.message_labels.any(
                    EmailMessageLabel.label.has(
                        or_(
                            EmailLabel.name.ilike(label),
                            EmailLabel.gmail_label_id.ilike(label)
                        )
                    )
                )
            )

        if search and search.strip():
            term = f"%{search.strip()}%"
            query = query.filter(
                or_(
                    EmailMessage.subject.ilike(term),
                    EmailMessage.sender.ilike(term),
                    EmailMessage.snippet.ilike(term),
                )
            )

        total = query.count()

        offset = max(0, (page - 1) * page_size)
        items = (
            query
            .options(
                joinedload(EmailMessage.connected_account),
                joinedload(EmailMessage.message_labels).joinedload(EmailMessageLabel.label),
                joinedload(EmailMessage.analysis),
            )
            .order_by(desc(EmailMessage.internal_date), desc(EmailMessage.id))
            .offset(offset)
            .limit(page_size)
            .all()
        )

        return items, total
