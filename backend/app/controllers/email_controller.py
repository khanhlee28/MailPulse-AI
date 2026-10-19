from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import get_current_active_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.email import (
    EmailListPaginationResponse,
    EmailMessageDetailResponse,
    EmailThreadResponse,
)
from app.services.email_service import EmailService

router = APIRouter(tags=["Unified Inbox & Emails"])

@router.get(
    "/emails",
    response_model=EmailListPaginationResponse,
    summary="List messages across all connected Gmail inboxes or filtered by account"
)
def list_emails(
    account_id: Optional[int] = Query(None, description="Optional connected account ID to filter"),
    label: Optional[str] = Query(None, description="Filter by label (e.g. INBOX, STARRED, SENT)"),
    category: Optional[str] = Query(None, description="Filter by AI primary category (e.g. DEADLINE, TASK, MEETING)"),
    is_read: Optional[bool] = Query(None, description="Filter by read/unread state"),
    is_starred: Optional[bool] = Query(None, description="Filter by starred status"),
    has_attachment: Optional[bool] = Query(None, description="Filter messages with attachments"),
    search: Optional[str] = Query(None, description="Keyword search in subject, sender, or snippet"),
    page: int = Query(1, ge=1, description="Page number starting at 1"),
    page_size: int = Query(25, ge=1, le=100, description="Page size"),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = EmailService(db)
    return service.get_emails(
        user_id=current_user.id,
        account_id=account_id,
        label=label,
        category=category,
        is_read=is_read,
        is_starred=is_starred,
        has_attachment=has_attachment,
        search=search,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/emails/{message_id}",
    response_model=EmailMessageDetailResponse,
    summary="Get full details of a specific email message"
)
def get_email_detail(
    message_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = EmailService(db)
    return service.get_email_detail(
        message_id=message_id,
        user_id=current_user.id,
    )


@router.get(
    "/threads/{thread_id}",
    response_model=EmailThreadResponse,
    summary="Get all messages in a thread in chronological order"
)
def get_thread_detail(
    thread_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = EmailService(db)
    return service.get_thread_detail(
        thread_id=thread_id,
        user_id=current_user.id,
    )
