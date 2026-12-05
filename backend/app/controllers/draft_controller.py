from typing import Optional, List
from fastapi import APIRouter, Depends, Request, status, Query
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.user import User
from app.api.deps import (
    get_current_user,
    get_client_ip,
    require_ai_processing,
    require_beta_consent,
)
from app.core.rate_limiter import rate_limit_beta_ai
from app.schemas.draft import (
    DraftCreateRequest,
    DraftUpdateRequest,
    DraftResponse,
    DraftListResponse,
    SendEmailRequest,
    SendEmailResponse
)
from app.schemas.smart_reply import (
    SmartReplyRequest,
    SmartReplyResponse,
    ReplyActionRequest,
    ReplyAllActionRequest,
    ForwardActionRequest,
    ComposeAiRequest
)
from app.services.draft_service import DraftService
from app.services.smart_reply_service import SmartReplyService

router = APIRouter(tags=["Drafts & Composer"])
draft_service = DraftService()
smart_reply_service = SmartReplyService()

def format_draft_response(draft) -> DraftResponse:
    sender_email = draft.connected_account.email_address if draft.connected_account else None
    return DraftResponse(
        id=draft.id,
        connected_account_id=draft.connected_account_id,
        sender_email=sender_email,
        gmail_draft_id=draft.gmail_draft_id,
        to_recipients=draft.to_recipients,
        cc_recipients=draft.cc_recipients,
        bcc_recipients=draft.bcc_recipients,
        subject=draft.subject,
        body_plain=draft.body_plain,
        body_html=draft.body_html,
        in_reply_to_message_id=draft.in_reply_to_message_id,
        thread_id=draft.thread_id,
        status=draft.status,
        source=draft.source,
        persona_id=draft.persona_id,
        ai_generated=draft.ai_generated,
        sent_message_id=draft.sent_message_id,
        sent_at=draft.sent_at,
        created_at=draft.created_at,
        updated_at=draft.updated_at,
    )

# ----------------- SMART REPLY & ACTIONS -----------------

@router.post(
    "/emails/ai-compose",
    response_model=SmartReplyResponse,
    dependencies=[
        Depends(require_beta_consent),
        Depends(require_ai_processing),
        Depends(rate_limit_beta_ai),
    ],
)
def generate_ai_compose(
    req: ComposeAiRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate structured AI email draft from scratch based on user prompt/intent."""
    ip = get_client_ip(request)
    return smart_reply_service.generate_compose_draft(db, current_user.id, req, client_ip=ip)

@router.post(
    "/emails/{message_id}/smart-reply",
    response_model=SmartReplyResponse,
    dependencies=[
        Depends(require_beta_consent),
        Depends(require_ai_processing),
        Depends(rate_limit_beta_ai),
    ],
)
def get_smart_reply(
    message_id: str,
    req: SmartReplyRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate structured AI reply suggestions for an email."""
    ip = get_client_ip(request)
    return smart_reply_service.generate_smart_reply(db, current_user.id, message_id, req, client_ip=ip)

@router.post(
    "/emails/{message_id}/reply",
    response_model=DraftResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[
        Depends(require_beta_consent),
        Depends(require_ai_processing),
        Depends(rate_limit_beta_ai),
    ],
)
def prepare_reply(
    message_id: str,
    req: ReplyActionRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a draft reply to the original email sender."""
    ip = get_client_ip(request)
    draft = smart_reply_service.prepare_reply(db, current_user.id, message_id, req, client_ip=ip)
    return format_draft_response(draft)

@router.post(
    "/emails/{message_id}/reply-all",
    response_model=DraftResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[
        Depends(require_beta_consent),
        Depends(require_ai_processing),
        Depends(rate_limit_beta_ai),
    ],
)
def prepare_reply_all(
    message_id: str,
    req: ReplyAllActionRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a draft reply-all preserving the thread and participants."""
    ip = get_client_ip(request)
    draft = smart_reply_service.prepare_reply_all(db, current_user.id, message_id, req, client_ip=ip)
    return format_draft_response(draft)

@router.post(
    "/emails/{message_id}/forward",
    response_model=DraftResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_beta_consent), Depends(rate_limit_beta_ai)],
)
def prepare_forward(
    message_id: str,
    req: ForwardActionRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a forward draft with original message headers preserved."""
    ip = get_client_ip(request)
    draft = smart_reply_service.prepare_forward(db, current_user.id, message_id, req, client_ip=ip)
    return format_draft_response(draft)

# ----------------- DRAFT CRUD & ACTIONS -----------------

@router.post("/drafts", response_model=DraftResponse, status_code=status.HTTP_201_CREATED)
def create_draft(
    req: DraftCreateRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new local email draft."""
    ip = get_client_ip(request)
    draft = draft_service.create_draft(db, current_user.id, req, client_ip=ip)
    return format_draft_response(draft)

@router.get("/drafts", response_model=DraftListResponse)
def list_drafts(
    status_filter: Optional[str] = Query(None, alias="status"),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List email drafts for the current user."""
    total, drafts = draft_service.list_drafts(
        db, current_user.id, status_filter=status_filter, limit=limit, offset=offset
    )
    return DraftListResponse(
        total=total,
        drafts=[format_draft_response(d) for d in drafts]
    )

@router.get("/drafts/{draft_id}", response_model=DraftResponse)
def get_draft(
    draft_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get draft details by ID."""
    draft = draft_service.get_draft(db, draft_id, current_user.id)
    return format_draft_response(draft)

@router.put("/drafts/{draft_id}", response_model=DraftResponse)
def update_draft(
    draft_id: int,
    req: DraftUpdateRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update draft content."""
    ip = get_client_ip(request)
    draft = draft_service.update_draft(db, draft_id, current_user.id, req, client_ip=ip)
    return format_draft_response(draft)

@router.delete(
    "/drafts/{draft_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_beta_consent)],
)
def delete_draft(
    draft_id: int,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a draft locally and remotely on Gmail."""
    ip = get_client_ip(request)
    draft_service.delete_draft(db, draft_id, current_user.id, client_ip=ip)

@router.post(
    "/drafts/{draft_id}/save-to-gmail",
    response_model=DraftResponse,
    dependencies=[Depends(require_beta_consent)],
)
def save_to_gmail(
    draft_id: int,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Synchronize a local draft into the user's Gmail Drafts folder."""
    ip = get_client_ip(request)
    draft = draft_service.save_to_gmail(db, draft_id, current_user.id, client_ip=ip)
    return format_draft_response(draft)

@router.post(
    "/drafts/{draft_id}/send",
    response_model=SendEmailResponse,
    dependencies=[Depends(require_beta_consent)],
)
def send_draft(
    draft_id: int,
    req: SendEmailRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Send an email draft via Gmail API. Explicit confirmation required."""
    ip = get_client_ip(request)
    return draft_service.send_draft(
        db, draft_id, current_user.id, confirm_send=req.confirm_send, client_ip=ip
    )
