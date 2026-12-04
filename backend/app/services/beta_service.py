import logging
from datetime import datetime, timezone
from typing import Optional, Tuple

from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.beta import BETA_POLICY_VERSION
from app.core.security import decrypt_token
from app.models.analysis import Deadline, EmailAnalysis, ExtractedAction
from app.models.beta import BetaConsent, BetaFeedback
from app.models.connected_account import ConnectedAccount
from app.models.email import (
    EmailAttachment,
    EmailDraft,
    EmailLabel,
    EmailMessage,
    EmailMessageLabel,
    EmailThread,
)
from app.models.persona import Persona
from app.models.security import AuditLog, GoogleIdentity, OAuthTransaction, RefreshToken
from app.models.sync import SyncState
from app.models.user import User
from app.services.google_oauth_service import GoogleOAuthService

logger = logging.getLogger("mailpulse.beta")


class BetaService:
    def __init__(self, db: Session):
        self.db = db

    def consent_status(self, user_id: int) -> Tuple[Optional[datetime], bool]:
        consent = (
            self.db.query(BetaConsent)
            .filter(
                BetaConsent.user_id == user_id,
                BetaConsent.policy_version == BETA_POLICY_VERSION,
            )
            .first()
        )
        return (consent.accepted_at if consent else None, consent is not None)

    def accept_consent(self, user_id: int, ip_address: Optional[str]) -> BetaConsent:
        existing = (
            self.db.query(BetaConsent)
            .filter(
                BetaConsent.user_id == user_id,
                BetaConsent.policy_version == BETA_POLICY_VERSION,
            )
            .first()
        )
        if existing:
            return existing

        consent = BetaConsent(
            user_id=user_id,
            policy_version=BETA_POLICY_VERSION,
            accepted_at=datetime.now(timezone.utc),
            ip_address=ip_address,
        )
        self.db.add(consent)
        try:
            self.db.commit()
        except IntegrityError:
            self.db.rollback()
            existing = (
                self.db.query(BetaConsent)
                .filter(
                    BetaConsent.user_id == user_id,
                    BetaConsent.policy_version == BETA_POLICY_VERSION,
                )
                .first()
            )
            if not existing:
                raise
            return existing
        self.db.refresh(consent)
        return consent

    def save_feedback(
        self,
        user_id: int,
        message: str,
        page_path: Optional[str],
        error_code: Optional[str],
    ) -> BetaFeedback:
        feedback = BetaFeedback(
            user_id=user_id,
            message=message.strip(),
            page_path=page_path,
            error_code=error_code,
        )
        self.db.add(feedback)
        self.db.commit()
        self.db.refresh(feedback)
        return feedback

    def delete_user_data(self, user: User) -> Tuple[int, int]:
        accounts = (
            self.db.query(ConnectedAccount)
            .filter(ConnectedAccount.user_id == user.id)
            .all()
        )
        revoked = 0
        revocation_failures = 0
        google = GoogleOAuthService()
        for account in accounts:
            encrypted_token = account.encrypted_refresh_token or account.encrypted_access_token
            if not encrypted_token:
                continue
            try:
                token = decrypt_token(encrypted_token)
            except (ValueError, TypeError):
                revocation_failures += 1
                logger.warning(
                    "Could not decrypt Google token during beta cleanup for user_id=%s account_id=%s",
                    user.id,
                    account.id,
                )
                continue
            if google.revoke_token(token):
                revoked += 1
            else:
                revocation_failures += 1
                logger.warning(
                    "Google token revocation failed during beta cleanup for user_id=%s account_id=%s",
                    user.id,
                    account.id,
                )

        account_ids = [account.id for account in accounts]
        message_ids = [
            row[0]
            for row in self.db.query(EmailMessage.id)
            .filter(EmailMessage.connected_account_id.in_(account_ids))
            .all()
        ] if account_ids else []
        action_ids = [
            row[0]
            for row in self.db.query(ExtractedAction.id)
            .filter(ExtractedAction.email_message_id.in_(message_ids))
            .all()
        ] if message_ids else []

        if message_ids:
            self.db.query(Deadline).filter(
                or_(
                    Deadline.email_message_id.in_(message_ids),
                    Deadline.action_id.in_(action_ids) if action_ids else False,
                )
            ).delete(synchronize_session=False)
            self.db.query(ExtractedAction).filter(
                ExtractedAction.email_message_id.in_(message_ids)
            ).delete(synchronize_session=False)
            self.db.query(EmailAnalysis).filter(
                EmailAnalysis.email_message_id.in_(message_ids)
            ).delete(synchronize_session=False)
            self.db.query(EmailAttachment).filter(
                EmailAttachment.message_id.in_(message_ids)
            ).delete(synchronize_session=False)
            self.db.query(EmailMessageLabel).filter(
                EmailMessageLabel.message_id.in_(message_ids)
            ).delete(synchronize_session=False)

        if account_ids:
            self.db.query(EmailDraft).filter(
                EmailDraft.connected_account_id.in_(account_ids)
            ).delete(synchronize_session=False)
            self.db.query(EmailMessage).filter(
                EmailMessage.connected_account_id.in_(account_ids)
            ).delete(synchronize_session=False)
            self.db.query(EmailThread).filter(
                EmailThread.connected_account_id.in_(account_ids)
            ).delete(synchronize_session=False)
            self.db.query(EmailLabel).filter(
                EmailLabel.connected_account_id.in_(account_ids)
            ).delete(synchronize_session=False)
            self.db.query(SyncState).filter(
                SyncState.connected_account_id.in_(account_ids)
            ).delete(synchronize_session=False)
            self.db.query(OAuthTransaction).filter(
                OAuthTransaction.connected_account_id.in_(account_ids)
            ).delete(synchronize_session=False)

        self.db.query(ConnectedAccount).filter(
            ConnectedAccount.user_id == user.id
        ).delete(synchronize_session=False)
        self.db.query(Persona).filter(Persona.user_id == user.id).delete(
            synchronize_session=False
        )
        self.db.query(RefreshToken).filter(RefreshToken.user_id == user.id).delete(
            synchronize_session=False
        )
        self.db.query(GoogleIdentity).filter(GoogleIdentity.user_id == user.id).delete(
            synchronize_session=False
        )
        self.db.query(OAuthTransaction).filter(OAuthTransaction.user_id == user.id).delete(
            synchronize_session=False
        )
        self.db.query(BetaConsent).filter(BetaConsent.user_id == user.id).delete(
            synchronize_session=False
        )
        self.db.query(BetaFeedback).filter(BetaFeedback.user_id == user.id).delete(
            synchronize_session=False
        )
        self.db.query(AuditLog).filter(AuditLog.user_id == user.id).delete(
            synchronize_session=False
        )
        self.db.query(User).filter(User.id == user.id).delete(synchronize_session=False)
        self.db.commit()
        return revoked, revocation_failures
