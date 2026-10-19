from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, ForeignKey, func, Unicode, UnicodeText
from sqlalchemy.orm import relationship
from app.db.base import Base

class Persona(Base):
    __tablename__ = "personas"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(Unicode(100), nullable=False)
    description = Column(UnicodeText, nullable=True)
    tone = Column(String(50), nullable=False, default="professional")
    language = Column(String(20), nullable=False, default="vi")
    greeting_style = Column(Unicode(255), nullable=True)
    closing_style = Column(Unicode(255), nullable=True)
    is_default = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    user = relationship("User", back_populates="personas")
    drafts = relationship("EmailDraft", back_populates="persona")
