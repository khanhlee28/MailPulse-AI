from datetime import datetime
from typing import Optional, Dict, Any
from sqlalchemy.orm import Session
from app.core.security import hash_token
from app.models.user import User

class UserRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, user_id: int) -> Optional[User]:
        return self.db.query(User).filter(User.id == user_id).first()

    def get_by_email(self, email: str) -> Optional[User]:
        return self.db.query(User).filter(User.email == email.strip().lower()).first()

    def get_by_reset_token(self, token: str) -> Optional[User]:
        return self.db.query(User).filter(User.reset_password_token == hash_token(token)).first()

    def create(self, email: str, hashed_password: str, full_name: Optional[str] = None) -> User:
        user = self.create_pending(email, hashed_password, full_name)
        self.db.commit()
        self.db.refresh(user)
        return user

    def create_pending(self, email: str, hashed_password: str, full_name: Optional[str] = None, *, is_verified: bool = True) -> User:
        user = User(
            email=email.strip().lower(),
            hashed_password=hashed_password,
            full_name=full_name.strip() if full_name else None,
            is_active=True,
            is_verified=is_verified,
        )
        self.db.add(user)
        self.db.flush()
        return user

    def update(self, user: User, data: Dict[str, Any]) -> User:
        for field, value in data.items():
            if hasattr(user, field):
                setattr(user, field, value)
        self.db.commit()
        self.db.refresh(user)
        return user

    def save(self, user: User) -> User:
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return user
