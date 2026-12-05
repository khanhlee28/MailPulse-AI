from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
)

from app.db.base import Base


class BetaConsent(Base):
    __tablename__ = "beta_consents"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    policy_version = Column(String(50), nullable=False)
    accepted_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    ip_address = Column(String(50), nullable=True)

    __table_args__ = (
        UniqueConstraint("user_id", "policy_version", name="uq_beta_consents_user_policy"),
    )


class BetaFeedback(Base):
    __tablename__ = "beta_feedback"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    message = Column(Text, nullable=False)
    page_path = Column(String(500), nullable=True)
    error_code = Column(String(100), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)


class AIProcessingConsentEvent(Base):
    __tablename__ = "ai_processing_consent_events"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    action = Column(String(20), nullable=False, default="OPT_IN")
    enabled = Column(Boolean, nullable=False)
    policy_version = Column(String(50), nullable=False)
    changed_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False, index=True)
