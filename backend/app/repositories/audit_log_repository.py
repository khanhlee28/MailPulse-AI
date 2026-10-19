from typing import Optional
from sqlalchemy.orm import Session
from app.models.security import AuditLog

class AuditLogRepository:
    def __init__(self, db: Optional[Session] = None):
        self.db = db

    def create(
        self,
        action: str,
        user_id: Optional[int] = None,
        resource_type: Optional[str] = None,
        resource_id: Optional[str] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
        details: Optional[str] = None,
        db: Optional[Session] = None,
    ) -> AuditLog:
        session = db or self.db
        if not session:
            raise ValueError("Database session required to create audit log.")
        log = AuditLog(
            user_id=user_id,
            action=action,
            resource_type=resource_type,
            resource_id=resource_id,
            ip_address=ip_address,
            user_agent=user_agent,
            details=details,
        )
        session.add(log)
        session.commit()
        session.refresh(log)
        return log

    def create_log(
        self,
        db: Session,
        action: str,
        user_id: Optional[int] = None,
        resource_type: Optional[str] = None,
        resource_id: Optional[str] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
        details: Optional[str] = None,
    ) -> AuditLog:
        return self.create(
            action=action,
            user_id=user_id,
            resource_type=resource_type,
            resource_id=resource_id,
            ip_address=ip_address,
            user_agent=user_agent,
            details=details,
            db=db,
        )
