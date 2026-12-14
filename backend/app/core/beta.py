from fastapi import HTTPException, status

from app.core.config import settings


BETA_POLICY_VERSION = "beta-v1.1"
AI_POLICY_VERSION = "v1.1"
POLICY_VERSIONS = {
    "privacy": "v1.3",
    "terms": "v1.3",
    "ai_processing": AI_POLICY_VERSION,
    "beta_participation": BETA_POLICY_VERSION,
    "cookie": "v1.2",
    "data_retention": "v1.3",
    "subprocessors": "v1.1",
    "account_deletion": "v1.1",
    "security_incident": "v1.2",
}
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
    provider = settings.AI_PROVIDER or "unavailable"
    ai_configured = provider == "ollama"
    development_mock = provider == "mock" and not settings.is_cloud_environment
    operator_name = settings.BETA_OPERATOR_NAME or "MailPulse AI"
    contact_email = settings.BETA_CONTACT_EMAIL.strip() or None
    return {
        "operator": operator_name,
        "operator_name": operator_name,
        "contact_email": contact_email,
        "environment": settings.ENVIRONMENT,
        "public_registration_enabled": settings.public_registration_enabled,
        "password_auth_enabled": settings.PASSWORD_AUTH_ENABLED,
        "gmail_integration_enabled": settings.gmail_integration_enabled,
        "gmail_data_scope": (
            [
                "Email headers, sender/recipient details, subject, snippets, message body, labels and attachment metadata required for inbox display and analysis.",
                "Gmail access is limited to the granted gmail.readonly and gmail.compose scopes; sending requires explicit user confirmation.",
            ]
            if settings.gmail_integration_enabled
            else []
        ),
        "human_in_the_loop": "AI suggestions are drafts only. The tester reviews and confirms any email send.",
        "ai_provider": provider,
        "ai_status": (
            "configured_not_health_checked"
            if ai_configured
            else "development_mock"
            if development_mock
            else "disabled"
        ),
        "ai_opt_in_available": ai_configured or development_mock,
        "ai_hosting_type": "hosted" if ai_configured else "local_backend" if development_mock else "none",
        "ai_model": settings.OLLAMA_MODEL if ai_configured else None,
        "ai_policy_version": AI_POLICY_VERSION,
        "policy_versions": dict(POLICY_VERSIONS),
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
            "Chưa có tác vụ tự động xóa dữ liệu theo lịch. Dữ liệu được lưu cho đến khi bạn xóa tài khoản "
            "hoặc yêu cầu đơn vị vận hành xử lý. Mã xác minh hết hiệu lực sau 10 phút; "
            "liên kết khôi phục mật khẩu hết hiệu lực sau 30 phút. Bản sao lưu và nhật ký "
            "của nhà cung cấp có vòng đời riêng được đơn vị vận hành công bố."
            if settings.public_registration_enabled else
            f"No automatic retention job is configured. The {settings.BETA_RETENTION_DAYS}-day "
            "post-beta cleanup period is an operational target, not automatic enforcement; "
            "the beta operator must perform end-of-pilot cleanup. Users can also delete their data "
            "from account settings."
        ),
        "support_contact": (
            contact_email
            or "Biểu mẫu Phản hồi Beta tại /settings/accounts (hoặc mục Hồ sơ cá nhân)"
        ),
    }
