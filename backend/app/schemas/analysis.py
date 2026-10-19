from datetime import datetime
from typing import Dict, List, Optional
from pydantic import BaseModel, ConfigDict, Field

# Supported Categories
VALID_CATEGORIES = [
    "IMPORTANT",
    "NEED_REPLY",
    "DEADLINE",
    "MEETING",
    "APPROVAL",
    "TASK",
    "FYI",
    "NOTIFICATION",
    "PROMOTION",
    "SPAM_OR_LOW_PRIORITY",
    "OTHER",
]

# Supported Priority Levels
VALID_PRIORITY_LEVELS = ["LOW", "MEDIUM", "HIGH", "CRITICAL"]


class ActionItemExtract(BaseModel):
    title: str
    description: Optional[str] = None
    assignee: Optional[str] = None
    confidence: float = 0.85


class DeadlineExtract(BaseModel):
    raw_text: str
    parsed_datetime: Optional[datetime] = None
    confidence: float = 0.8


class StructuredAIOutput(BaseModel):
    """Normalized structured output from AI Provider."""
    summary: str
    primary_category: str
    secondary_categories: List[str] = Field(default_factory=list)
    category_confidence: float = 0.9
    need_reply: bool = False
    priority_ai_signal: float = 0.5  # 0.0 to 1.0
    actions: List[ActionItemExtract] = Field(default_factory=list)
    deadlines: List[DeadlineExtract] = Field(default_factory=list)


# --- Response & Request Schemas ---

class ExtractedActionResponse(BaseModel):
    id: int
    email_message_id: int
    analysis_id: Optional[int] = None
    title: str
    description: Optional[str] = None
    assignee: Optional[str] = None
    status: str
    confidence: float
    created_at: datetime
    email_subject: Optional[str] = None
    account_email: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class DeadlineResponse(BaseModel):
    id: int
    email_message_id: int
    action_id: Optional[int] = None
    raw_deadline_text: str
    deadline_at: Optional[datetime] = None
    timezone: Optional[str] = None
    status: str
    confidence: float
    created_at: datetime
    email_subject: Optional[str] = None
    account_email: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class EmailAnalysisResponse(BaseModel):
    id: int
    email_message_id: int
    summary: Optional[str] = None
    primary_category: str
    secondary_categories: List[str] = Field(default_factory=list)
    category_confidence: float
    priority_score: int
    priority_level: str
    priority_reason: Optional[str] = None
    need_reply: bool
    analysis_status: str
    model_name: Optional[str] = None
    analyzed_at: Optional[datetime] = None
    created_at: datetime
    actions: List[ExtractedActionResponse] = Field(default_factory=list)
    deadlines: List[DeadlineResponse] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)


class BatchAnalyzeRequest(BaseModel):
    message_ids: List[int] = Field(..., max_length=20)
    force: bool = False


class BatchAnalyzeResponse(BaseModel):
    total_requested: int
    analyzed: int
    skipped: int
    failed: int
    results: List[EmailAnalysisResponse]


class ActionStatusUpdateRequest(BaseModel):
    status: str = Field(..., pattern="^(pending|in_progress|completed)$")


class DeadlineStatusUpdateRequest(BaseModel):
    status: str = Field(..., pattern="^(upcoming|overdue|completed)$")


class DashboardSummaryResponse(BaseModel):
    # Legacy fields (kept for backward compat)
    emails_analyzed: int = 0
    high_priority_emails: int = 0
    need_reply_count: int = 0
    upcoming_deadlines: int = 0
    pending_actions: int = 0
    # New extended fields for Dashboard
    total_emails: int = 0
    unread_emails: int = 0
    starred_emails: int = 0
    analyzed_emails: int = 0  # alias for emails_analyzed
    # Category breakdown: primary_category -> count
    category_breakdown: Dict[str, int] = {}
