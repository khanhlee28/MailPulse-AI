from datetime import datetime, timezone
from typing import Iterable, Optional
from sqlalchemy import case, func
from sqlalchemy.orm import Session
from app.models.email import EmailMessage, EmailThread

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
            thread.is_unread = is_unread
            thread.is_starred = is_starred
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

    def recompute_aggregates(self, thread_ids: Iterable[int]) -> None:
        ids = set(thread_ids)
        if not ids:
            return

        message_stats = (
            self.db.query(
                EmailMessage.thread_id,
                func.count(EmailMessage.id),
                func.sum(case((EmailMessage.is_read.is_(False), 1), else_=0)),
                func.sum(case((EmailMessage.is_starred.is_(True), 1), else_=0)),
            )
            .filter(EmailMessage.thread_id.in_(ids))
            .group_by(EmailMessage.thread_id)
            .all()
        )
        stats_by_thread_id = {
            thread_id: (count, unread_count, starred_count)
            for thread_id, count, unread_count, starred_count in message_stats
        }
        latest_messages = {}
        for message in (
            self.db.query(
                EmailMessage.thread_id,
                EmailMessage.subject,
                EmailMessage.snippet,
                EmailMessage.internal_date,
            )
            .filter(EmailMessage.thread_id.in_(ids))
            .order_by(
                EmailMessage.thread_id,
                EmailMessage.internal_date.is_(None),
                EmailMessage.internal_date.desc(),
                EmailMessage.id.desc(),
            )
            .all()
        ):
            latest_messages.setdefault(message.thread_id, message)

        for thread in self.db.query(EmailThread).filter(EmailThread.id.in_(ids)).all():
            stats = stats_by_thread_id.get(thread.id)
            if stats is None:
                self.db.delete(thread)
                continue
            count, unread_count, starred_count = stats
            thread.message_count = count
            thread.is_unread = bool(unread_count)
            thread.is_starred = bool(starred_count)
            latest_message = latest_messages[thread.id]
            thread.subject = latest_message.subject
            thread.snippet = latest_message.snippet
            thread.last_message_date = latest_message.internal_date

        self.db.commit()
