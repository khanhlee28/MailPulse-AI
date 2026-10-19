from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, Float, ForeignKey, func, Unicode, UnicodeText
from sqlalchemy.orm import relationship
from app.db.base import Base

class EmailAnalysis(Base):
    __tablename__ = "email_analysis"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    email_message_id = Column(Integer, ForeignKey("email_messages.id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    summary = Column(UnicodeText, nullable=True)
    primary_category = Column(String(50), nullable=False, index=True)
    secondary_categories = Column(UnicodeText, nullable=True)  # JSON-encoded list of string categories
    category_confidence = Column(Float, default=0.0, nullable=False)
    priority_score = Column(Integer, default=0, nullable=False)
    priority_level = Column(String(20), default="LOW", nullable=False, index=True)  # LOW, MEDIUM, HIGH, CRITICAL
    priority_reason = Column(UnicodeText, nullable=True)
    need_reply = Column(Boolean, default=False, nullable=False)
    analysis_status = Column(String(50), default="pending", nullable=False, index=True)  # pending, processing, completed, failed, skipped
    model_name = Column(String(100), nullable=True)
    analyzed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    message = relationship("EmailMessage", back_populates="analysis")
    actions = relationship("ExtractedAction", back_populates="analysis", cascade="all, delete-orphan")


class ExtractedAction(Base):
    __tablename__ = "extracted_actions"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    email_message_id = Column(Integer, ForeignKey("email_messages.id", ondelete="CASCADE"), nullable=False, index=True)
    analysis_id = Column(Integer, ForeignKey("email_analysis.id", ondelete="NO ACTION"), nullable=True, index=True)
    title = Column(Unicode(500), nullable=False)
    description = Column(UnicodeText, nullable=True)
    assignee = Column(Unicode(255), nullable=True)
    status = Column(String(50), default="pending", nullable=False, index=True)  # pending, in_progress, completed
    confidence = Column(Float, default=0.0, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    message = relationship("EmailMessage", back_populates="actions")
    analysis = relationship("EmailAnalysis", back_populates="actions")
    deadlines = relationship("Deadline", back_populates="action")


class Deadline(Base):
    __tablename__ = "deadlines"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    email_message_id = Column(Integer, ForeignKey("email_messages.id", ondelete="CASCADE"), nullable=False, index=True)
    action_id = Column(Integer, ForeignKey("extracted_actions.id", ondelete="NO ACTION"), nullable=True, index=True)
    raw_deadline_text = Column(Unicode(500), nullable=False)
    deadline_at = Column(DateTime(timezone=True), nullable=True, index=True)
    timezone = Column(String(50), default="Asia/Ho_Chi_Minh", nullable=True)
    status = Column(String(50), default="upcoming", nullable=False, index=True)  # upcoming, overdue, completed
    confidence = Column(Float, default=0.0, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    message = relationship("EmailMessage", back_populates="deadlines")
    action = relationship("ExtractedAction", back_populates="deadlines")
