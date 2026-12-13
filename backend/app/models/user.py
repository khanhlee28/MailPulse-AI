from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime, false, func
from sqlalchemy.orm import relationship
from app.db.base import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=True)
    avatar_url = Column(String(500), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    is_verified = Column(Boolean, default=True, nullable=False)
    # Increment after a credential change to invalidate already-issued JWTs.
    token_version = Column(Integer, default=0, server_default="0", nullable=False)
    verification_code_hash = Column(String(64), nullable=True)
    verification_registration_hash = Column(String(64), nullable=True)
    verification_expires_at = Column(DateTime(timezone=True), nullable=True)
    verification_sent_at = Column(DateTime(timezone=True), nullable=True)
    verification_attempts = Column(Integer, default=0, server_default="0", nullable=False)
    password_reset_sent_at = Column(DateTime(timezone=True), nullable=True)
    ai_processing_enabled = Column(Boolean, default=False, server_default=false(), nullable=False)
    reset_password_token = Column(String(255), nullable=True)
    reset_password_token_expires_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    connected_accounts = relationship("ConnectedAccount", back_populates="user", cascade="all, delete-orphan")
    refresh_tokens = relationship("RefreshToken", back_populates="user", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="user")
    personas = relationship("Persona", back_populates="user", cascade="all, delete-orphan")
    google_identities = relationship("GoogleIdentity", back_populates="user", cascade="all, delete-orphan")
