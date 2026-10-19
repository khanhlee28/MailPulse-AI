from datetime import datetime
from typing import Optional
from sqlalchemy.orm import Session
from app.models.security import RefreshToken

class RefreshTokenRepository:
    def __init__(self, db: Session):
        self.db = db

    def create(self, user_id: int, token_hash: str, expires_at: datetime) -> RefreshToken:
        refresh_token = RefreshToken(
            user_id=user_id,
            token=token_hash,
            expires_at=expires_at,
            revoked=False,
        )
        self.db.add(refresh_token)
        self.db.commit()
        self.db.refresh(refresh_token)
        return refresh_token

    def get_by_token(self, token_hash: str) -> Optional[RefreshToken]:
        return self.db.query(RefreshToken).filter(RefreshToken.token == token_hash).first()

    def revoke(self, token_hash: str) -> bool:
        record = self.get_by_token(token_hash)
        if record:
            record.revoked = True
            self.db.commit()
            return True
        return False

    def revoke_all_for_user(self, user_id: int) -> int:
        count = self.db.query(RefreshToken).filter(
            RefreshToken.user_id == user_id,
            RefreshToken.revoked == False
        ).update({"revoked": True})
        self.db.commit()
        return count
