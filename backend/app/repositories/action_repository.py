from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models.analysis import ExtractedAction
from app.models.email import EmailMessage
from app.models.connected_account import ConnectedAccount

class ActionRepository:
    def __init__(self, db: Session):
        self.db = db

    def create_action(
        self,
        email_message_id: int,
        analysis_id: Optional[int],
        title: str,
        description: Optional[str] = None,
        assignee: Optional[str] = None,
        confidence: float = 0.85,
        status: str = "pending",
    ) -> ExtractedAction:
        action = ExtractedAction(
            email_message_id=email_message_id,
            analysis_id=analysis_id,
            title=title,
            description=description,
            assignee=assignee,
            confidence=confidence,
            status=status,
        )
        self.db.add(action)
        self.db.commit()
        self.db.refresh(action)
        return action

    def delete_by_id(self, action: ExtractedAction):
        self.db.delete(action)
        self.db.commit()

    def delete_by_analysis_id(self, analysis_id: int):
        self.db.query(ExtractedAction).filter(ExtractedAction.analysis_id == analysis_id).delete()
        self.db.commit()

    def delete_by_message_id(self, email_message_id: int):
        self.db.query(ExtractedAction).filter(ExtractedAction.email_message_id == email_message_id).delete()
        self.db.commit()

    def get_by_id_and_user(self, action_id: int, user_id: int) -> Optional[ExtractedAction]:
        return (
            self.db.query(ExtractedAction)
            .join(EmailMessage, ExtractedAction.email_message_id == EmailMessage.id)
            .join(ConnectedAccount, EmailMessage.connected_account_id == ConnectedAccount.id)
            .filter(
                ExtractedAction.id == action_id,
                ConnectedAccount.user_id == user_id
            )
            .first()
        )

    def update_status(self, action: ExtractedAction, status: str) -> ExtractedAction:
        action.status = status
        self.db.commit()
        self.db.refresh(action)
        return action

    def list_by_user(
        self,
        user_id: int,
        status: Optional[str] = None,
        account_id: Optional[int] = None,
        limit: int = 100
    ) -> List[ExtractedAction]:
        query = (
            self.db.query(ExtractedAction)
            .join(EmailMessage, ExtractedAction.email_message_id == EmailMessage.id)
            .join(ConnectedAccount, EmailMessage.connected_account_id == ConnectedAccount.id)
            .filter(ConnectedAccount.user_id == user_id)
        )
        if status:
            query = query.filter(ExtractedAction.status == status)
        if account_id:
            query = query.filter(ConnectedAccount.id == account_id)
        return query.order_by(ExtractedAction.created_at.desc()).limit(limit).all()

    def count_pending_by_user(self, user_id: int) -> int:
        return (
            self.db.query(func.count(ExtractedAction.id))
            .join(EmailMessage, ExtractedAction.email_message_id == EmailMessage.id)
            .join(ConnectedAccount, EmailMessage.connected_account_id == ConnectedAccount.id)
            .filter(
                ConnectedAccount.user_id == user_id,
                ExtractedAction.status.in_(["pending", "in_progress"])
            )
            .scalar() or 0
        )
