from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, ConfigDict, Field

class DraftCreateRequest(BaseModel):
    connected_account_id: int
    to_recipients: str = Field(..., description="Comma-separated or single recipient email")
    cc_recipients: Optional[str] = None
    bcc_recipients: Optional[str] = None
    subject: str = Field(..., max_length=1000)
    body_plain: str = Field(default="")
    body_html: Optional[str] = None
    in_reply_to_message_id: Optional[str] = None
    thread_id: Optional[str] = None
    persona_id: Optional[int] = None
    ai_generated: bool = False
    source: str = "compose"

class DraftUpdateRequest(BaseModel):
    to_recipients: Optional[str] = None
    cc_recipients: Optional[str] = None
    bcc_recipients: Optional[str] = None
    subject: Optional[str] = None
    body_plain: Optional[str] = None
    body_html: Optional[str] = None
    persona_id: Optional[int] = None

class SendEmailRequest(BaseModel):
    confirm_send: bool = Field(..., description="Explicit confirmation required to send email")

class SendEmailResponse(BaseModel):
    message: str
    sent_message_id: Optional[str] = None
    sent_at: Optional[datetime] = None
    status: str

class DraftResponse(BaseModel):
    id: int
    connected_account_id: int
    sender_email: Optional[str] = None
    gmail_draft_id: Optional[str] = None
    to_recipients: Optional[str] = None
    cc_recipients: Optional[str] = None
    bcc_recipients: Optional[str] = None
    subject: Optional[str] = None
    body_plain: Optional[str] = None
    body_html: Optional[str] = None
    in_reply_to_message_id: Optional[str] = None
    thread_id: Optional[str] = None
    status: str
    source: str
    persona_id: Optional[int] = None
    ai_generated: bool
    sent_message_id: Optional[str] = None
    sent_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

class DraftListResponse(BaseModel):
    total: int
    drafts: List[DraftResponse]
