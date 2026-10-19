from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field, computed_field

class SyncStatusResponse(BaseModel):
    account_id: int = Field(validation_alias="connected_account_id")
    sync_status: str
    last_sync_at: Optional[datetime] = None
    error_message: Optional[str] = None
    synced_messages_count: int = 0
    history_id: Optional[str] = None

    @computed_field
    def status(self) -> str:
        return self.sync_status

    @computed_field
    def last_error(self) -> Optional[str]:
        return self.error_message

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class SyncSummaryResponse(BaseModel):
    account_id: int
    synced_messages: int = 0
    synced_threads: int = 0
    labels: int = 0
    attachments: int = 0
    status: str = "completed"
    error: Optional[str] = None
