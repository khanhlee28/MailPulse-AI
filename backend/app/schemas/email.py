import re
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict

EMAIL_SENDER_REGEX = r'^(.*?)(?:\s*<([^>]+)>)?$'

def parse_sender_info(raw_sender: str):
    if not raw_sender:
        return "", ""
    raw = raw_sender.strip()
    match = re.match(r'^(?:["\']?(.*?)["\']?\s+)?<([^>]+)>$', raw)
    if match:
        name = (match.group(1) or "").strip()
        email = (match.group(2) or "").strip()
        return email, name or email
    if "@" in raw:
        return raw, raw
    return raw, raw


class EmailAttachmentResponse(BaseModel):
    id: int
    gmail_attachment_id: Optional[str] = None
    filename: str
    mime_type: Optional[str] = None
    size_bytes: int = 0

    model_config = ConfigDict(from_attributes=True)


class EmailLabelResponse(BaseModel):
    id: int
    gmail_label_id: str
    name: str
    label_type: str = "user"
    color: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class EmailMessageListItemResponse(BaseModel):
    id: int
    connected_account_id: int
    thread_id: Optional[int] = None
    gmail_message_id: str
    sender: str
    sender_email: Optional[str] = None
    sender_name: Optional[str] = None
    recipient: Optional[str] = None
    subject: Optional[str] = None
    snippet: Optional[str] = None
    internal_date: Optional[datetime] = None
    is_read: bool = False
    is_starred: bool = False
    is_archived: bool = False
    is_trashed: bool = False
    has_attachments: bool = False
    labels: List[str] = []
    account_email: Optional[str] = None
    primary_category: Optional[str] = None
    priority_level: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class EmailMessageDetailResponse(BaseModel):
    id: int
    connected_account_id: int
    thread_id: Optional[int] = None
    gmail_message_id: str
    sender: str
    sender_email: Optional[str] = None
    sender_name: Optional[str] = None
    recipient: Optional[str] = None
    cc: Optional[str] = None
    bcc: Optional[str] = None
    subject: Optional[str] = None
    snippet: Optional[str] = None
    body_plain: Optional[str] = None
    body_html: Optional[str] = None
    internal_date: Optional[datetime] = None
    is_read: bool = False
    is_starred: bool = False
    is_archived: bool = False
    is_trashed: bool = False
    has_attachments: bool = False
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    account_email: Optional[str] = None
    attachments: List[EmailAttachmentResponse] = []
    labels: List[EmailLabelResponse] = []

    model_config = ConfigDict(from_attributes=True)


class EmailThreadResponse(BaseModel):
    id: int
    connected_account_id: int
    gmail_thread_id: str
    subject: Optional[str] = None
    snippet: Optional[str] = None
    last_message_date: Optional[datetime] = None
    message_count: int = 1
    is_unread: bool = False
    is_starred: bool = False
    messages: List[EmailMessageListItemResponse] = []

    model_config = ConfigDict(from_attributes=True)


class EmailListPaginationResponse(BaseModel):
    items: List[EmailMessageListItemResponse]
    page: int
    page_size: int
    total: int
