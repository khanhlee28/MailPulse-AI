from datetime import datetime, timezone
from typing import Optional
from sqlalchemy.orm import Session
from app.models.email import EmailThread

class EmailThreadRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, thread_id: int) -> Optional[EmailThread]:
        return self.db.query(EmailThread).filter(EmailThread.id == thread_id).first()

    def get_by_account_and_gmail_id(self, account_id: int, gmail_thread_id: str) -> Optional[EmailThread]:
        return self.db.query(EmailThread).filter(
            EmailThread.connected_account_id == account_id,
            EmailThread.gmail_thread_id == gmail_thread_id
        ).first()

    def upsert_thread(
        self,
        account_id: int,
        gmail_thread_id: str,
        subject: Optional[str] = None,
        snippet: Optional[str] = None,
        last_message_date: Optional[datetime] = None,
        is_unread: bool = False,
        is_starred: bool = False,
    ) -> EmailThread:
        thread = self.get_by_account_and_gmail_id(account_id, gmail_thread_id)
        if thread:
            if subject:
                thread.subject = subject
            if snippet:
                thread.snippet = snippet
            if last_message_date:
                current_date = thread.last_message_date
                if current_date is None:
                    thread.last_message_date = last_message_date
                else:
                    # SQL Server and SQLite may return naive datetimes while
                    # Gmail dates are UTC-aware. Normalize both before compare.
                    incoming_utc = (
                        last_message_date.replace(tzinfo=timezone.utc)
                        if last_message_date.tzinfo is None
                        else last_message_date.astimezone(timezone.utc)
                    )
                    current_utc = (
                        current_date.replace(tzinfo=timezone.utc)
                        if current_date.tzinfo is None
                        else current_date.astimezone(timezone.utc)
                    )
                    if incoming_utc > current_utc:
                        thread.last_message_date = last_message_date
            thread.is_unread = is_unread or thread.is_unread
            thread.is_starred = is_starred or thread.is_starred
            thread.message_count = (thread.message_count or 1) + 1
        else:
            thread = EmailThread(
                connected_account_id=account_id,
                gmail_thread_id=gmail_thread_id,
                subject=subject,
                snippet=snippet,
                last_message_date=last_message_date,
                message_count=1,
                is_unread=is_unread,
                is_starred=is_starred,
            )
            self.db.add(thread)
        self.db.commit()
        self.db.refresh(thread)
        return thread
