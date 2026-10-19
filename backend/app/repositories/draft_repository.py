from typing import List, Optional
from sqlalchemy.orm import Session, joinedload
from app.models.email import EmailDraft
from app.models.connected_account import ConnectedAccount

class DraftRepository:
    def create(self, db: Session, draft: EmailDraft) -> EmailDraft:
        db.add(draft)
        db.commit()
        db.refresh(draft)
        return draft

    def get_by_id(self, db: Session, draft_id: int) -> Optional[EmailDraft]:
        return db.query(EmailDraft).options(
            joinedload(EmailDraft.connected_account)
        ).filter(EmailDraft.id == draft_id).first()

    def get_by_id_and_user(self, db: Session, draft_id: int, user_id: int) -> Optional[EmailDraft]:
        return db.query(EmailDraft).join(
            ConnectedAccount, EmailDraft.connected_account_id == ConnectedAccount.id
        ).options(
            joinedload(EmailDraft.connected_account)
        ).filter(
            EmailDraft.id == draft_id,
            ConnectedAccount.user_id == user_id
        ).first()

    def list_by_user(
        self,
        db: Session,
        user_id: int,
        status: Optional[str] = None,
        limit: int = 50,
        offset: int = 0
    ) -> List[EmailDraft]:
        query = db.query(EmailDraft).join(
            ConnectedAccount, EmailDraft.connected_account_id == ConnectedAccount.id
        ).options(
            joinedload(EmailDraft.connected_account)
        ).filter(
            ConnectedAccount.user_id == user_id
        )

        if status:
            query = query.filter(EmailDraft.status == status)

        return query.order_by(EmailDraft.updated_at.desc()).offset(offset).limit(limit).all()

    def count_by_user(self, db: Session, user_id: int, status: Optional[str] = None) -> int:
        query = db.query(EmailDraft).join(
            ConnectedAccount, EmailDraft.connected_account_id == ConnectedAccount.id
        ).filter(
            ConnectedAccount.user_id == user_id
        )
        if status:
            query = query.filter(EmailDraft.status == status)
        return query.count()

    def update(self, db: Session, draft: EmailDraft) -> EmailDraft:
        db.commit()
        db.refresh(draft)
        return draft

    def delete(self, db: Session, draft: EmailDraft) -> None:
        db.delete(draft)
        db.commit()
