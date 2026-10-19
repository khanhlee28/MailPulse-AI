from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_active_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.user import UserProfileResponse, UpdateProfileRequest
from app.services.user_service import UserService

router = APIRouter(prefix="/users", tags=["Users"])

@router.get(
    "/me",
    response_model=UserProfileResponse,
    summary="Get current user profile"
)
def get_my_profile(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = UserService(db)
    return service.get_profile(current_user.id)


@router.put(
    "/me",
    response_model=UserProfileResponse,
    summary="Update current user profile"
)
def update_my_profile(
    req: UpdateProfileRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = UserService(db)
    return service.update_profile(current_user, req)
