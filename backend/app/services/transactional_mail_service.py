"""Transactional email over HTTPS; never log codes, reset tokens or provider bodies."""
import httpx
from email.utils import parseaddr
from fastapi import HTTPException
from app.core.config import settings


class TransactionalMailService:
    def send(self, *, recipient: str, subject: str, text: str, idempotency_key: str) -> None:
        if not settings.mail_configured:
            raise HTTPException(503, "Email delivery is not configured. Please try again later.")
        if settings.MAIL_PROVIDER == "brevo":
            sender_name, sender_email = parseaddr(settings.MAIL_FROM)
            url = "https://api.brevo.com/v3/smtp/email"
            headers = {"api-key": settings.BREVO_API_KEY}
            body = {
                "sender": {"name": sender_name or "MailPulse AI", "email": sender_email},
                "to": [{"email": recipient}], "subject": subject, "textContent": text,
            }
            identifier = "messageId"
        else:
            url = "https://api.resend.com/emails"
            headers = {"Authorization": f"Bearer {settings.RESEND_API_KEY}", "Idempotency-Key": idempotency_key}
            body = {"from": settings.MAIL_FROM, "to": [recipient], "subject": subject, "text": text}
            identifier = "id"
        try:
            with httpx.Client(timeout=10.0, follow_redirects=False) as client:
                response = client.post(url, headers=headers, json=body)
                response.raise_for_status()
                payload = response.json()
                if not isinstance(payload, dict) or not isinstance(payload.get(identifier), str) or not payload[identifier]:
                    raise ValueError("Missing delivery identifier")
        except (httpx.HTTPError, ValueError):
            # Provider errors can contain personal information and credentials.
            raise HTTPException(503, "Email could not be sent. Please try again later.") from None
