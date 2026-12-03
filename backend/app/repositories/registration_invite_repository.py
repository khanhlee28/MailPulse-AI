from sqlalchemy.orm import Session

from app.models.security import RegistrationInviteUse


class RegistrationInviteRepository:
    def __init__(self, db: Session):
        self.db = db

    def has_been_used(self, code_hash: str) -> bool:
        return (
            self.db.query(RegistrationInviteUse.code_hash)
            .filter(RegistrationInviteUse.code_hash == code_hash)
            .first()
            is not None
        )

    def record_use(self, code_hash: str) -> None:
        self.db.add(RegistrationInviteUse(code_hash=code_hash))
