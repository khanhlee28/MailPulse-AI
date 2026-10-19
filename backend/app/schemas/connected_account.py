from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict

class ConnectedAccountResponse(BaseModel):
    id: int
    user_id: int
    provider: str
    email_address: str
    account_name: Optional[str] = None
    provider_account_id: Optional[str] = None
    token_expires_at: Optional[datetime] = None
    scopes: Optional[str] = None
    is_default: bool
    sync_enabled: bool
    connection_status: str
    is_active: bool
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class UpdateSyncRequest(BaseModel):
    sync_enabled: bool


class GoogleAuthUrlResponse(BaseModel):
    authorization_url: str
    state: str
