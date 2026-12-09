import re
import json
import logging
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.services.beta_service import require_ai_processing_enabled
from app.models.email import EmailMessage
from app.models.connected_account import ConnectedAccount
from app.models.analysis import EmailAnalysis, ExtractedAction, Deadline
from app.schemas.analysis import (
    EmailAnalysisResponse,
    ExtractedActionResponse,
    DeadlineResponse,
    BatchAnalyzeResponse,
    DashboardSummaryResponse,
    StructuredAIOutput,
)
from app.repositories.email_analysis_repository import EmailAnalysisRepository
from app.repositories.action_repository import ActionRepository
from app.repositories.deadline_repository import DeadlineRepository
from app.repositories.email_repository import EmailRepository
from app.repositories.audit_log_repository import AuditLogRepository
from app.services.ai_provider import get_ai_provider, AIProvider
from app.services.priority_service import PriorityService
from app.services.deadline_parser_service import DeadlineParserService

logger = logging.getLogger("mailpulse.analysis")

class EmailAnalysisService:
    def __init__(self, db: Session, ai_provider: Optional[AIProvider] = None):
        self.db = db
        self.ai_repo = EmailAnalysisRepository(db)
        self.action_repo = ActionRepository(db)
        self.deadline_repo = DeadlineRepository(db)
        self.email_repo = EmailRepository(db)
        self.audit_repo = AuditLogRepository(db)
        self.ai_provider = ai_provider or get_ai_provider()

    def _normalize_text(self, text: Optional[str]) -> str:
        """Strip HTML tags and excessive whitespace."""
        if not text:
            return ""
        # Remove HTML tags if present
        clean = re.sub(r"<[^>]+>", " ", text)
        # Collapse multiple whitespaces
        clean = re.sub(r"\s+", " ", clean).strip()
        # Cap length to 4000 characters to prevent token overflow
        return clean[:4000]

    def _build_analysis_response(self, analysis_id: int) -> EmailAnalysisResponse:
        analysis = (
            self.db.query(self.ai_repo.db.query(EmailMessage).filter_by(id=analysis_id).subquery())
            if False else self.ai_repo.db.query(self.ai_repo.get_by_message_id(analysis_id).__class__).filter_by(id=analysis_id).first()
        )
        return self._format_response(analysis)

    def _format_response(self, analysis) -> EmailAnalysisResponse:
        sec_cats = []
        if analysis.secondary_categories:
            try:
                sec_cats = json.loads(analysis.secondary_categories)
            except Exception:
                sec_cats = []

        # Load actions and deadlines
        actions_list = []
        for act in analysis.actions:
            actions_list.append(ExtractedActionResponse(
                id=act.id,
                email_message_id=act.email_message_id,
                analysis_id=act.analysis_id,
                title=act.title,
                description=act.description,
                assignee=act.assignee,
                status=act.status,
                confidence=act.confidence,
                created_at=act.created_at,
                email_subject=act.message.subject if act.message else None,
                account_email=act.message.connected_account.email_address if act.message and act.message.connected_account else None,
            ))

        deadlines_list = []
        dls = self.db.query(Deadline).filter(Deadline.email_message_id == analysis.email_message_id).all()
        for dl in dls:
            deadlines_list.append(DeadlineResponse(
                id=dl.id,
                email_message_id=dl.email_message_id,
                action_id=dl.action_id,
                raw_deadline_text=dl.raw_deadline_text,
                deadline_at=dl.deadline_at,
                timezone=dl.timezone,
                status=dl.status,
                confidence=dl.confidence,
                created_at=dl.created_at,
                email_subject=dl.message.subject if dl.message else None,
                account_email=dl.message.connected_account.email_address if dl.message and dl.message.connected_account else None,
            ))

        return EmailAnalysisResponse(
            id=analysis.id,
            email_message_id=analysis.email_message_id,
            summary=analysis.summary,
            primary_category=analysis.primary_category,
            secondary_categories=sec_cats,
            category_confidence=analysis.category_confidence,
            priority_score=analysis.priority_score,
            priority_level=analysis.priority_level,
            priority_reason=analysis.priority_reason,
            need_reply=analysis.need_reply,
            analysis_status=analysis.analysis_status,
            model_name=analysis.model_name,
            analyzed_at=analysis.analyzed_at,
            created_at=analysis.created_at,
            actions=actions_list,
            deadlines=deadlines_list,
        )

    def analyze_single_email(
        self,
        message_id: int,
        user_id: int,
        force: bool = False,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> EmailAnalysisResponse:
        require_ai_processing_enabled(self.db, user_id)

        # 1. Ownership & existence check
        message = self.email_repo.get_by_id_and_user(message_id, user_id)
        if not message:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Email message not found or access denied"
            )

        # 2. Check if already completed and force is False
        existing = self.ai_repo.get_by_message_id(message.id)
        if existing and existing.analysis_status == "completed" and not force:
            return self._format_response(existing)

        # 3. Check if currently processing to prevent concurrent duplicates
        if existing and existing.analysis_status == "processing":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Analysis already in progress for this email"
            )

        # 4. Pre-filter validation
        body_content = message.body_plain or message.snippet or ""
        normalized_body = self._normalize_text(body_content)

        # If email is totally empty, mark skipped safely
        if not normalized_body and not message.subject:
            skipped_record = self.ai_repo.create_or_update(
                email_message_id=message.id,
                summary="Email content is empty.",
                primary_category="OTHER",
                secondary_categories=[],
                category_confidence=1.0,
                priority_score=0,
                priority_level="LOW",
                priority_reason="Empty email body and subject",
                need_reply=False,
                analysis_status="skipped",
                model_name="pre-filter",
            )
            return self._format_response(skipped_record)

        # Set status processing
        self.ai_repo.set_status(message.id, "processing")
        self.audit_repo.create(
            action="EMAIL_ANALYSIS_STARTED",
            user_id=user_id,
            resource_type="email_message",
            resource_id=str(message.id),
            ip_address=ip_address,
            user_agent=user_agent,
            details=json.dumps({"message_id": message.id}),
        )

        try:
            # 5. Call AI Provider
            ai_output = self.ai_provider.analyze_email(
                subject=message.subject or "",
                sender=message.sender or "",
                body_text=normalized_body,
            )

            # 6. Parse deadlines using DeadlineParserService
            parsed_deadlines = []
            has_parsed_dl = False
            for dl in ai_output.deadlines:
                dt_val, conf = DeadlineParserService.parse_deadline(dl.raw_text)
                if dt_val:
                    has_parsed_dl = True
                parsed_deadlines.append({
                    "raw_text": dl.raw_text,
                    "deadline_at": dt_val,
                    "confidence": conf or dl.confidence,
                })

            # 7. Calculate hybrid Priority Score
            priority_info = PriorityService.calculate_priority(
                message=message,
                ai_output=ai_output,
                has_parsed_deadline=has_parsed_dl
            )

            # 8. Clean old deadlines and actions for this message if re-analyzing
            self.deadline_repo.delete_by_message_id(message.id)
            self.action_repo.delete_by_message_id(message.id)

            # 9. Persist EmailAnalysis
            analysis = self.ai_repo.create_or_update(
                email_message_id=message.id,
                summary=ai_output.summary,
                primary_category=ai_output.primary_category,
                secondary_categories=ai_output.secondary_categories,
                category_confidence=ai_output.category_confidence,
                priority_score=priority_info["score"],
                priority_level=priority_info["level"],
                priority_reason=priority_info["reason"],
                need_reply=ai_output.need_reply,
                analysis_status="completed",
                model_name=getattr(self.ai_provider, "model_name", "mock-heuristic"),
            )

            # 10. Persist Actions & Link Deadlines
            created_actions = []
            for act in ai_output.actions:
                act_rec = self.action_repo.create_action(
                    email_message_id=message.id,
                    analysis_id=analysis.id,
                    title=act.title,
                    description=act.description,
                    assignee=act.assignee,
                    confidence=act.confidence,
                    status="pending",
                )
                created_actions.append(act_rec)

            primary_action_id = created_actions[0].id if created_actions else None
            for dl_item in parsed_deadlines:
                self.deadline_repo.create_deadline(
                    email_message_id=message.id,
                    action_id=primary_action_id,
                    raw_deadline_text=dl_item["raw_text"],
                    deadline_at=dl_item["deadline_at"],
                    timezone="Asia/Ho_Chi_Minh",
                    confidence=dl_item["confidence"],
                    status="upcoming",
                )

            # Audit log completion
            self.audit_repo.create(
                action="EMAIL_ANALYSIS_COMPLETED",
                user_id=user_id,
                resource_type="email_message",
                resource_id=str(message.id),
                ip_address=ip_address,
                user_agent=user_agent,
                details=json.dumps({
                    "category": analysis.primary_category,
                    "priority_score": analysis.priority_score,
                    "actions_count": len(created_actions),
                    "deadlines_count": len(parsed_deadlines),
                }),
            )

            self.db.refresh(analysis)
            return self._format_response(analysis)

        except Exception as exc:
            logger.error(f"Analysis failed for message {message_id}: {exc}", exc_info=True)
            err_msg = str(getattr(exc, "detail", str(exc)))
            self.ai_repo.set_status(message.id, "failed", error_reason=err_msg[:500])
            self.audit_repo.create(
                action="EMAIL_ANALYSIS_FAILED",
                user_id=user_id,
                resource_type="email_message",
                resource_id=str(message.id),
                ip_address=ip_address,
                user_agent=user_agent,
                details=json.dumps({"error": err_msg[:200]}),
            )
            if isinstance(exc, HTTPException):
                raise exc
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Email analysis failed: {err_msg}"
            )

    def analyze_batch(
        self,
        message_ids: List[int],
        user_id: int,
        force: bool = False,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> BatchAnalyzeResponse:
        require_ai_processing_enabled(self.db, user_id)
        if len(message_ids) > 20:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Batch size exceeds maximum limit of 20 emails"
            )

        results = []
        analyzed_count = 0
        skipped_count = 0
        failed_count = 0

        for mid in message_ids:
            try:
                res = self.analyze_single_email(
                    message_id=mid,
                    user_id=user_id,
                    force=force,
                    ip_address=ip_address,
                    user_agent=user_agent,
                )
                results.append(res)
                if res.analysis_status == "completed":
                    analyzed_count += 1
                elif res.analysis_status == "skipped":
                    skipped_count += 1
            except Exception as e:
                failed_count += 1
                logger.warning(f"Batch item failed for message {mid}: {e}")

        return BatchAnalyzeResponse(
            total_requested=len(message_ids),
            analyzed=analyzed_count,
            skipped=skipped_count,
            failed=failed_count,
            results=results,
        )

    def get_email_analysis(self, message_id: int, user_id: int) -> Optional[EmailAnalysisResponse]:
        message = self.email_repo.get_by_id_and_user(message_id, user_id)
        if not message:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Email message not found or access denied"
            )
        analysis = self.ai_repo.get_by_message_id(message_id)
        if not analysis:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Analysis not found for this email. Please analyze it first."
            )
        return self._format_response(analysis)

    def get_dashboard_summary(self, user_id: int) -> DashboardSummaryResponse:
        emails_analyzed = self.ai_repo.count_analyzed_by_user(user_id)
        high_priority = self.ai_repo.count_high_priority_by_user(user_id)
        need_reply = self.ai_repo.count_need_reply_by_user(user_id)
        pending_actions = self.action_repo.count_pending_by_user(user_id)
        upcoming_deadlines = self.deadline_repo.count_upcoming_by_user(user_id)

        # Extended stats: total / unread / starred from email messages
        try:
            total_emails = self.db.query(EmailMessage).join(
                ConnectedAccount, EmailMessage.connected_account_id == ConnectedAccount.id
            ).filter(ConnectedAccount.user_id == user_id).count()

            unread_emails = self.db.query(EmailMessage).join(
                ConnectedAccount, EmailMessage.connected_account_id == ConnectedAccount.id
            ).filter(
                ConnectedAccount.user_id == user_id,
                EmailMessage.is_read == False,
            ).count()

            starred_emails = self.db.query(EmailMessage).join(
                ConnectedAccount, EmailMessage.connected_account_id == ConnectedAccount.id
            ).filter(
                ConnectedAccount.user_id == user_id,
                EmailMessage.is_starred == True,
            ).count()
        except Exception:
            total_emails = 0
            unread_emails = 0
            starred_emails = 0

        category_breakdown = self.ai_repo.count_by_category(user_id)

        return DashboardSummaryResponse(
            emails_analyzed=emails_analyzed,
            high_priority_emails=high_priority,
            need_reply_count=need_reply,
            upcoming_deadlines=upcoming_deadlines,
            pending_actions=pending_actions,
            total_emails=total_emails,
            unread_emails=unread_emails,
            starred_emails=starred_emails,
            analyzed_emails=emails_analyzed,
            category_breakdown=category_breakdown,
        )


    def update_action_status(
        self,
        action_id: int,
        user_id: int,
        new_status: str,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> ExtractedActionResponse:
        action = self.action_repo.get_by_id_and_user(action_id, user_id)
        if not action:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Action item not found or access denied"
            )
        old_status = action.status
        updated = self.action_repo.update_status(action, new_status)

        self.audit_repo.create(
            action="ACTION_STATUS_CHANGED",
            user_id=user_id,
            resource_type="extracted_action",
            resource_id=str(action.id),
            ip_address=ip_address,
            user_agent=user_agent,
            details=json.dumps({"old_status": old_status, "new_status": new_status}),
        )

        return ExtractedActionResponse(
            id=updated.id,
            email_message_id=updated.email_message_id,
            analysis_id=updated.analysis_id,
            title=updated.title,
            description=updated.description,
            assignee=updated.assignee,
            status=updated.status,
            confidence=updated.confidence,
            created_at=updated.created_at,
            email_subject=updated.message.subject if updated.message else None,
            account_email=updated.message.connected_account.email_address if updated.message and updated.message.connected_account else None,
        )

    def update_deadline_status(
        self,
        deadline_id: int,
        user_id: int,
        new_status: str,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> DeadlineResponse:
        deadline = self.deadline_repo.get_by_id_and_user(deadline_id, user_id)
        if not deadline:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Deadline not found or access denied"
            )
        old_status = deadline.status
        updated = self.deadline_repo.update_status(deadline, new_status)

        self.audit_repo.create(
            action="DEADLINE_STATUS_CHANGED",
            user_id=user_id,
            resource_type="deadline",
            resource_id=str(deadline.id),
            ip_address=ip_address,
            user_agent=user_agent,
            details=json.dumps({"old_status": old_status, "new_status": new_status}),
        )

        return DeadlineResponse(
            id=updated.id,
            email_message_id=updated.email_message_id,
            action_id=updated.action_id,
            raw_deadline_text=updated.raw_deadline_text,
            deadline_at=updated.deadline_at,
            timezone=updated.timezone,
            status=updated.status,
            confidence=updated.confidence,
            created_at=updated.created_at,
            email_subject=updated.message.subject if updated.message else None,
            account_email=updated.message.connected_account.email_address if updated.message and updated.message.connected_account else None,
        )
