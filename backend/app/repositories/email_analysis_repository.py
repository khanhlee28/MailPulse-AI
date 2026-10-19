import json
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models.analysis import EmailAnalysis
from app.models.email import EmailMessage
from app.models.connected_account import ConnectedAccount

class EmailAnalysisRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_message_id(self, email_message_id: int) -> Optional[EmailAnalysis]:
        return (
            self.db.query(EmailAnalysis)
            .filter(EmailAnalysis.email_message_id == email_message_id)
            .first()
        )

    def create_or_update(
        self,
        email_message_id: int,
        summary: Optional[str],
        primary_category: str,
        secondary_categories: List[str],
        category_confidence: float,
        priority_score: int,
        priority_level: str,
        priority_reason: Optional[str],
        need_reply: bool,
        analysis_status: str,
        model_name: Optional[str] = None,
    ) -> EmailAnalysis:
        analysis = self.get_by_message_id(email_message_id)
        sec_cat_json = json.dumps(secondary_categories) if secondary_categories else "[]"
        now = datetime.now(timezone.utc)

        if not analysis:
            analysis = EmailAnalysis(
                email_message_id=email_message_id,
                summary=summary,
                primary_category=primary_category,
                secondary_categories=sec_cat_json,
                category_confidence=category_confidence,
                priority_score=priority_score,
                priority_level=priority_level,
                priority_reason=priority_reason,
                need_reply=need_reply,
                analysis_status=analysis_status,
                model_name=model_name,
                analyzed_at=now,
            )
            self.db.add(analysis)
        else:
            analysis.summary = summary
            analysis.primary_category = primary_category
            analysis.secondary_categories = sec_cat_json
            analysis.category_confidence = category_confidence
            analysis.priority_score = priority_score
            analysis.priority_level = priority_level
            analysis.priority_reason = priority_reason
            analysis.need_reply = need_reply
            analysis.analysis_status = analysis_status
            analysis.model_name = model_name
            analysis.analyzed_at = now

        self.db.commit()
        self.db.refresh(analysis)
        return analysis

    def set_status(self, email_message_id: int, status: str, error_reason: Optional[str] = None) -> Optional[EmailAnalysis]:
        analysis = self.get_by_message_id(email_message_id)
        if not analysis:
            analysis = EmailAnalysis(
                email_message_id=email_message_id,
                primary_category="OTHER",
                analysis_status=status,
                priority_reason=error_reason,
            )
            self.db.add(analysis)
        else:
            analysis.analysis_status = status
            if error_reason:
                analysis.priority_reason = error_reason
        self.db.commit()
        self.db.refresh(analysis)
        return analysis

    def count_analyzed_by_user(self, user_id: int) -> int:
        return (
            self.db.query(func.count(EmailAnalysis.id))
            .join(EmailMessage, EmailAnalysis.email_message_id == EmailMessage.id)
            .join(ConnectedAccount, EmailMessage.connected_account_id == ConnectedAccount.id)
            .filter(
                ConnectedAccount.user_id == user_id,
                EmailAnalysis.analysis_status == "completed"
            )
            .scalar() or 0
        )

    def count_high_priority_by_user(self, user_id: int) -> int:
        return (
            self.db.query(func.count(EmailAnalysis.id))
            .join(EmailMessage, EmailAnalysis.email_message_id == EmailMessage.id)
            .join(ConnectedAccount, EmailMessage.connected_account_id == ConnectedAccount.id)
            .filter(
                ConnectedAccount.user_id == user_id,
                EmailAnalysis.analysis_status == "completed",
                EmailAnalysis.priority_level.in_(["HIGH", "CRITICAL"])
            )
            .scalar() or 0
        )

    def count_need_reply_by_user(self, user_id: int) -> int:
        return (
            self.db.query(func.count(EmailAnalysis.id))
            .join(EmailMessage, EmailAnalysis.email_message_id == EmailMessage.id)
            .join(ConnectedAccount, EmailMessage.connected_account_id == ConnectedAccount.id)
            .filter(
                ConnectedAccount.user_id == user_id,
                EmailAnalysis.analysis_status == "completed",
                EmailAnalysis.need_reply == True
            )
            .scalar() or 0
        )

    def count_by_category(self, user_id: int) -> Dict[str, int]:
        """
        Return a dict mapping primary_category → count for all completed analyses
        belonging to the given user.
        """
        rows = (
            self.db.query(EmailAnalysis.primary_category, func.count(EmailAnalysis.id))
            .join(EmailMessage, EmailAnalysis.email_message_id == EmailMessage.id)
            .join(ConnectedAccount, EmailMessage.connected_account_id == ConnectedAccount.id)
            .filter(
                ConnectedAccount.user_id == user_id,
                EmailAnalysis.analysis_status == "completed",
            )
            .group_by(EmailAnalysis.primary_category)
            .all()
        )
        return {row[0]: row[1] for row in rows if row[0]}

