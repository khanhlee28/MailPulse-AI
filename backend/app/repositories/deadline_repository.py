from datetime import datetime
from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models.analysis import Deadline
from app.models.email import EmailMessage
from app.models.connected_account import ConnectedAccount

class DeadlineRepository:
    def __init__(self, db: Session):
        self.db = db

    def create_deadline(
        self,
        email_message_id: int,
        action_id: Optional[int],
        raw_deadline_text: str,
        deadline_at: Optional[datetime] = None,
        timezone: str = "Asia/Ho_Chi_Minh",
        confidence: float = 0.8,
        status: str = "upcoming",
    ) -> Deadline:
        deadline = Deadline(
            email_message_id=email_message_id,
            action_id=action_id,
            raw_deadline_text=raw_deadline_text,
            deadline_at=deadline_at,
            timezone=timezone,
            confidence=confidence,
            status=status,
        )
        self.db.add(deadline)
        self.db.commit()
        self.db.refresh(deadline)
        return deadline

    def delete_by_id(self, deadline: Deadline):
        self.db.delete(deadline)
        self.db.commit()

    def delete_by_message_id(self, email_message_id: int):
        self.db.query(Deadline).filter(Deadline.email_message_id == email_message_id).delete()
        self.db.commit()

    def get_by_id_and_user(self, deadline_id: int, user_id: int) -> Optional[Deadline]:
        return (
            self.db.query(Deadline)
            .join(EmailMessage, Deadline.email_message_id == EmailMessage.id)
            .join(ConnectedAccount, EmailMessage.connected_account_id == ConnectedAccount.id)
            .filter(
                Deadline.id == deadline_id,
                ConnectedAccount.user_id == user_id
            )
            .first()
        )

    def update_status(self, deadline: Deadline, status: str) -> Deadline:
        deadline.status = status
        self.db.commit()
        self.db.refresh(deadline)
        return deadline

    def list_by_user(
        self,
        user_id: int,
        status: Optional[str] = None,
        account_id: Optional[int] = None,
        limit: int = 100
    ) -> List[Deadline]:
        query = (
            self.db.query(Deadline)
            .join(EmailMessage, Deadline.email_message_id == EmailMessage.id)
            .join(ConnectedAccount, EmailMessage.connected_account_id == ConnectedAccount.id)
            .filter(ConnectedAccount.user_id == user_id)
        )
        if status:
            query = query.filter(Deadline.status == status)
        if account_id:
            query = query.filter(ConnectedAccount.id == account_id)
        return query.order_by(Deadline.deadline_at.asc(), Deadline.created_at.desc()).limit(limit).all()

    def count_upcoming_by_user(self, user_id: int) -> int:
        return (
            self.db.query(func.count(Deadline.id))
            .join(EmailMessage, Deadline.email_message_id == EmailMessage.id)
            .join(ConnectedAccount, EmailMessage.connected_account_id == ConnectedAccount.id)
            .filter(
                ConnectedAccount.user_id == user_id,
                Deadline.status == "upcoming"
            )
            .scalar() or 0
        )
