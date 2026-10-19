from typing import Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.user import User
from app.repositories.user_repository import UserRepository
from app.schemas.user import UserProfileResponse, UpdateProfileRequest

class UserService:
    def __init__(self, db: Session):
        self.db = db
        self.user_repo = UserRepository(db)

    def get_profile(self, user_id: int) -> UserProfileResponse:
        user = self.user_repo.get_by_id(user_id)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        return UserProfileResponse.model_validate(user)

    def update_profile(self, user: User, req: UpdateProfileRequest) -> UserProfileResponse:
        update_data = {}
        if req.full_name is not None:
            update_data["full_name"] = req.full_name.strip()
        if req.avatar_url is not None:
            update_data["avatar_url"] = req.avatar_url.strip()

        updated_user = self.user_repo.update(user, update_data)
        return UserProfileResponse.model_validate(updated_user)
