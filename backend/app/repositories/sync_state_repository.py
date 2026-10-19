from datetime import datetime, timezone
from typing import Optional
from sqlalchemy.orm import Session
from app.models.sync import SyncState

class SyncStateRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_account_id(self, account_id: int) -> Optional[SyncState]:
        return self.db.query(SyncState).filter(SyncState.connected_account_id == account_id).first()

    def create_or_get(self, account_id: int) -> SyncState:
        state = self.get_by_account_id(account_id)
        if not state:
            state = SyncState(
                connected_account_id=account_id,
                sync_status="idle",
                synced_messages_count=0,
            )
            self.db.add(state)
            self.db.commit()
            self.db.refresh(state)
        return state

    def set_syncing(self, state: SyncState) -> SyncState:
        state.sync_status = "syncing"
        state.error_message = None
        self.db.commit()
        self.db.refresh(state)
        return state

    def set_completed(
        self,
        state: SyncState,
        history_id: Optional[str] = None,
        added_count: int = 0
    ) -> SyncState:
        state.sync_status = "completed"
        state.last_sync_at = datetime.now(timezone.utc)
        state.error_message = None
        if history_id:
            state.history_id = str(history_id)
        state.synced_messages_count = (state.synced_messages_count or 0) + added_count
        self.db.commit()
        self.db.refresh(state)
        return state

    def set_error(self, state: SyncState, error_message: str) -> SyncState:
        state.sync_status = "error"
        state.error_message = error_message[:1000] if error_message else "Unknown sync error"
        self.db.commit()
        self.db.refresh(state)
        return state
