from typing import List, Optional
from sqlalchemy.orm import Session
from app.models.email import EmailLabel, EmailMessageLabel

class EmailLabelRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_account(self, account_id: int) -> List[EmailLabel]:
        return self.db.query(EmailLabel).filter(EmailLabel.connected_account_id == account_id).all()

    def get_by_account_and_gmail_id(self, account_id: int, gmail_label_id: str) -> Optional[EmailLabel]:
        return self.db.query(EmailLabel).filter(
            EmailLabel.connected_account_id == account_id,
            EmailLabel.gmail_label_id == gmail_label_id
        ).first()

    def upsert_label(
        self,
        account_id: int,
        gmail_label_id: str,
        name: str,
        label_type: str = "user",
        color: Optional[str] = None
    ) -> EmailLabel:
        label = self.get_by_account_and_gmail_id(account_id, gmail_label_id)
        if label:
            label.name = name
            label.label_type = label_type
            if color:
                label.color = color
        else:
            label = EmailLabel(
                connected_account_id=account_id,
                gmail_label_id=gmail_label_id,
                name=name,
                label_type=label_type,
                color=color,
            )
            self.db.add(label)
        self.db.commit()
        self.db.refresh(label)
        return label

    def get_labels_for_message(self, message_id: int) -> List[EmailLabel]:
        return (
            self.db.query(EmailLabel)
            .join(EmailMessageLabel, EmailMessageLabel.label_id == EmailLabel.id)
            .filter(EmailMessageLabel.message_id == message_id)
            .all()
        )

    def set_message_labels(self, message_id: int, label_ids: List[int]):
        # Clear existing associations
        self.db.query(EmailMessageLabel).filter(EmailMessageLabel.message_id == message_id).delete()
        # Add new associations
        for lid in label_ids:
            assoc = EmailMessageLabel(message_id=message_id, label_id=lid)
            self.db.add(assoc)
        self.db.commit()
