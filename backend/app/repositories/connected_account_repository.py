from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from app.models.connected_account import ConnectedAccount
from app.models.sync import SyncState

class ConnectedAccountRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, account_id: int) -> Optional[ConnectedAccount]:
        return self.db.query(ConnectedAccount).filter(ConnectedAccount.id == account_id).first()

    def get_by_id_and_user(self, account_id: int, user_id: int) -> Optional[ConnectedAccount]:
        return self.db.query(ConnectedAccount).filter(
            ConnectedAccount.id == account_id,
            ConnectedAccount.user_id == user_id
        ).first()

    def get_by_user(self, user_id: int) -> List[ConnectedAccount]:
        return (
            self.db.query(ConnectedAccount)
            .filter(ConnectedAccount.user_id == user_id)
            .order_by(ConnectedAccount.is_default.desc(), ConnectedAccount.id.asc())
            .all()
        )

    def get_by_user_and_email(self, user_id: int, email_address: str) -> Optional[ConnectedAccount]:
        return self.db.query(ConnectedAccount).filter(
            ConnectedAccount.user_id == user_id,
            ConnectedAccount.email_address == email_address.strip().lower()
        ).first()

    def get_by_email(self, email_address: str) -> Optional[ConnectedAccount]:
        return self.db.query(ConnectedAccount).filter(
            ConnectedAccount.email_address == email_address.strip().lower()
        ).first()

    def get_all_by_email(self, email_address: str) -> List[ConnectedAccount]:
        return self.db.query(ConnectedAccount).filter(
            ConnectedAccount.email_address == email_address.strip().lower()
        ).all()

    def get_by_provider_identity(self, provider: str, provider_account_id: str) -> Optional[ConnectedAccount]:
        return self.db.query(ConnectedAccount).filter(
            ConnectedAccount.provider == provider,
            ConnectedAccount.provider_account_id == provider_account_id,
        ).first()

    def count_by_user(self, user_id: int) -> int:
        return self.db.query(ConnectedAccount).filter(
            ConnectedAccount.user_id == user_id
        ).count()

    def create(
        self,
        user_id: int,
        provider: str,
        email_address: str,
        account_name: Optional[str],
        provider_account_id: Optional[str],
        encrypted_access_token: str,
        encrypted_refresh_token: Optional[str],
        token_expires_at: Optional[Any],
        scopes: Optional[str],
        is_default: bool = False,
        sync_enabled: bool = True,
        connection_status: str = "connected",
    ) -> ConnectedAccount:
        account = ConnectedAccount(
            user_id=user_id,
            provider=provider,
            email_address=email_address.strip().lower(),
            account_name=account_name,
            provider_account_id=provider_account_id,
            encrypted_access_token=encrypted_access_token,
            encrypted_refresh_token=encrypted_refresh_token,
            token_expires_at=token_expires_at,
            scopes=scopes,
            is_default=is_default,
            sync_enabled=sync_enabled,
            connection_status=connection_status,
            is_active=True,
        )
        self.db.add(account)
        self.db.flush()

        # Initialize SyncState if not present
        sync_state = SyncState(
            connected_account_id=account.id,
            sync_status="idle",
            synced_messages_count=0,
        )
        self.db.add(sync_state)
        self.db.commit()
        self.db.refresh(account)
        return account

    def update(self, account: ConnectedAccount, data: Dict[str, Any]) -> ConnectedAccount:
        mutable_fields = {
            "provider_account_id",
            "email_address",
            "account_name",
            "encrypted_access_token",
            "encrypted_refresh_token",
            "token_expires_at",
            "scopes",
            "is_default",
            "sync_enabled",
            "connection_status",
            "is_active",
        }
        unsupported_fields = set(data) - mutable_fields
        if unsupported_fields:
            raise ValueError(f"Connected account fields cannot be updated: {', '.join(sorted(unsupported_fields))}")
        for field, value in data.items():
            setattr(account, field, value)
        self.db.commit()
        self.db.refresh(account)
        return account

    def set_default(self, user_id: int, account_id: int) -> Optional[ConnectedAccount]:
        # Reset all other accounts for this user
        self.db.query(ConnectedAccount).filter(
            ConnectedAccount.user_id == user_id
        ).update({"is_default": False})

        # Set targeted account as default
        target = self.get_by_id_and_user(account_id, user_id)
        if target:
            target.is_default = True
            self.db.commit()
            self.db.refresh(target)
            return target
        self.db.rollback()
        return None

    def disconnect(self, account: ConnectedAccount) -> ConnectedAccount:
        account.connection_status = "disconnected"
        account.is_active = False
        account.sync_enabled = False
        account.encrypted_access_token = ""
        account.encrypted_refresh_token = None
        self.db.commit()
        self.db.refresh(account)
        return account

    def delete(self, account: ConnectedAccount) -> None:
        self.db.delete(account)
        self.db.commit()
