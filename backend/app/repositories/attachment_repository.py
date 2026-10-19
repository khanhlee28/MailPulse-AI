from typing import List, Optional
from sqlalchemy.orm import Session
from app.models.email import EmailAttachment

class AttachmentRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_message_id(self, message_id: int) -> List[EmailAttachment]:
        return self.db.query(EmailAttachment).filter(EmailAttachment.message_id == message_id).all()

    def create_attachment(
        self,
        message_id: int,
        filename: str,
        gmail_attachment_id: Optional[str] = None,
        mime_type: Optional[str] = None,
        size_bytes: int = 0,
    ) -> EmailAttachment:
        att = EmailAttachment(
            message_id=message_id,
            gmail_attachment_id=gmail_attachment_id,
            filename=filename,
            mime_type=mime_type,
            size_bytes=size_bytes,
        )
        self.db.add(att)
        self.db.commit()
        self.db.refresh(att)
        return att
