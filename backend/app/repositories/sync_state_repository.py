from datetime import datetime, timezone
from typing import Optional
from sqlalchemy import or_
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

    def try_set_syncing(self, state: SyncState, stale_before: datetime) -> bool:
        now = datetime.now(timezone.utc)
        updated_count = (
            self.db.query(SyncState)
            .filter(SyncState.id == state.id)
            .filter(
                or_(
                    SyncState.sync_status != "syncing",
                    SyncState.updated_at.is_(None),
                    SyncState.updated_at < stale_before,
                )
            )
            .update(
                {
                    SyncState.sync_status: "syncing",
                    SyncState.error_message: None,
                    SyncState.updated_at: now,
                },
                synchronize_session=False,
            )
        )
        self.db.commit()
        if updated_count:
            self.db.refresh(state)
            return True
        return False

    def touch_syncing(self, state: SyncState) -> SyncState:
        if state.sync_status == "syncing":
            state.updated_at = datetime.now(timezone.utc)
            self.db.commit()
            self.db.refresh(state)
        return state

    def set_completed(
        self,
        state: SyncState,
        history_id: Optional[str] = None,
        added_count: int = 0,
        total_count: Optional[int] = None,
    ) -> SyncState:
        state.sync_status = "completed"
        state.last_sync_at = datetime.now(timezone.utc)
        state.error_message = None
        if history_id:
            state.history_id = str(history_id)
        if total_count is not None:
            state.synced_messages_count = total_count
        else:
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
