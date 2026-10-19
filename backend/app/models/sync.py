from sqlalchemy import Column, Integer, String, DateTime, Text, ForeignKey, func
from sqlalchemy.orm import relationship
from app.db.base import Base

class SyncState(Base):
    __tablename__ = "sync_states"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    connected_account_id = Column(Integer, ForeignKey("connected_accounts.id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    history_id = Column(String(100), nullable=True)
    last_sync_at = Column(DateTime(timezone=True), nullable=True)
    sync_status = Column(String(50), default="idle", nullable=False)  # 'idle', 'syncing', 'success', 'failed'
    error_message = Column(Text, nullable=True)
    synced_messages_count = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    connected_account = relationship("ConnectedAccount", back_populates="sync_state")
