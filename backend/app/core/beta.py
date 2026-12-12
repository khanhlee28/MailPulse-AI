from fastapi import HTTPException, status

from app.core.config import settings


BETA_POLICY_VERSION = "beta-v1.0"
AI_POLICY_VERSION = "v1.0"
BETA_ACCESS_DENIED = "Tài khoản chưa được cấp quyền tham gia Private Beta"


def ensure_beta_email_allowed(email: str) -> None:
    if not settings.is_private_beta:
        return
    try:
        allowed_emails = settings.beta_allowed_emails
    except ValueError as exc:
        raise RuntimeError("BETA_ALLOWED_EMAILS is invalid.") from exc
    if email.strip().lower() not in allowed_emails:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=BETA_ACCESS_DENIED,
        )


def consent_disclosure() -> dict:
    provider = settings.AI_PROVIDER or "mock"
    operator_name = settings.BETA_OPERATOR_NAME or "MailPulse AI"
    contact_email = settings.BETA_CONTACT_EMAIL.strip() or None
    return {
        "operator": operator_name,
        "operator_name": operator_name,
        "contact_email": contact_email,
        "environment": settings.ENVIRONMENT,
        "gmail_data_scope": [
            "Email headers, sender/recipient details, subject, snippets, message body, labels and attachment metadata required for inbox display and analysis.",
            "Gmail access is limited to the granted gmail.readonly and gmail.compose scopes; sending requires explicit user confirmation.",
        ],
        "human_in_the_loop": "AI suggestions are drafts only. The tester reviews and confirms any email send.",
        "ai_provider": provider,
        "ai_model": settings.OLLAMA_MODEL if provider == "ollama" else None,
        "ai_endpoint": settings.OLLAMA_BASE_URL if provider == "ollama" else None,
        "ai_policy_version": AI_POLICY_VERSION,
        "ai_requires_opt_in": True,
        "subprocessors": [
            item.strip()
            for item in settings.BETA_SUBPROCESSORS.split(",")
            if item.strip()
        ],
        "backend_host_region": settings.BACKEND_REGION or "Configured by deployment",
        "database_provider": settings.BETA_DATABASE_PROVIDER or "Configured by deployment",
        "database_region": settings.BETA_DATABASE_REGION or "Configured by deployment",
        "retention_days": settings.BETA_RETENTION_DAYS,
        "automatic_retention_enforced": False,
        "retention_statement": (
            "There is no automatic retention job. Users can delete their data from account settings; "
            "the beta operator must perform any end-of-pilot cleanup."
        ),
        "support_contact": (
            contact_email
            or "Biểu mẫu Phản hồi Beta tại /settings/accounts (hoặc mục Hồ sơ cá nhân)"
        ),
    }
