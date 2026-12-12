from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, ForeignKey, UniqueConstraint, Index, func, text
from sqlalchemy.orm import relationship
from app.db.base import Base

class ConnectedAccount(Base):
    __tablename__ = "connected_accounts"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    provider = Column(String(50), default="google", nullable=False)
    email_address = Column(String(255), nullable=False, index=True)
    account_name = Column(String(255), nullable=True)
    provider_account_id = Column(String(100), nullable=True)
    encrypted_access_token = Column(Text, nullable=False)
    encrypted_refresh_token = Column(Text, nullable=True)
    token_expires_at = Column(DateTime(timezone=True), nullable=True)
    scopes = Column(Text, nullable=True)
    is_default = Column(Boolean, default=False, nullable=False)
    sync_enabled = Column(Boolean, default=True, nullable=False)
    connection_status = Column(String(50), default="connected", nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    __table_args__ = (
        UniqueConstraint("user_id", "email_address", name="uq_user_connected_email"),
        Index(
            "uq_connected_accounts_provider_subject",
            "provider",
            "provider_account_id",
            unique=True,
            postgresql_where=provider_account_id.is_not(None),
            mssql_where=provider_account_id.is_not(None),
            sqlite_where=provider_account_id.is_not(None),
        ),
        Index(
            "uq_connected_accounts_user_default",
            "user_id",
            unique=True,
            postgresql_where=is_default.is_(True),
            mssql_where=text("is_default = 1"),
            sqlite_where=is_default.is_(True),
        ),
    )

    # Relationships
    user = relationship("User", back_populates="connected_accounts")
    sync_state = relationship("SyncState", back_populates="connected_account", uselist=False, cascade="all, delete-orphan")
    threads = relationship("EmailThread", back_populates="connected_account", cascade="all, delete-orphan")
    messages = relationship("EmailMessage", back_populates="connected_account", cascade="all, delete-orphan")
    labels = relationship("EmailLabel", back_populates="connected_account", cascade="all, delete-orphan")
    drafts = relationship("EmailDraft", back_populates="connected_account", cascade="all, delete-orphan")
