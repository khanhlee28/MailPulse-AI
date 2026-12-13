import pytest

from app.core.config import Settings, settings


def test_production_cors_contains_only_configured_beta_https_origin(monkeypatch):
    beta_origin = "https://mailpulse-ai-beta.vercel.app"
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    monkeypatch.setattr(settings, "FRONTEND_URL", beta_origin)
    monkeypatch.setattr(settings, "EXTRA_CORS_ORIGINS", beta_origin)

    assert settings.BACKEND_CORS_ORIGINS == [beta_origin]


def test_production_cors_rejects_localhost_origins(monkeypatch):
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    monkeypatch.setattr(settings, "FRONTEND_URL", "https://mailpulse-ai-beta.vercel.app")
    monkeypatch.setattr(
        settings,
        "EXTRA_CORS_ORIGINS",
        "https://mailpulse-ai-beta.vercel.app,http://localhost:5173",
    )

    with pytest.raises(RuntimeError, match="Production CORS origins must be HTTPS"):
        settings.BACKEND_CORS_ORIGINS


def test_private_beta_defaults_to_disabled_ai_provider():
    beta_settings = Settings(
        ENVIRONMENT="beta",
        DATABASE_URL="postgresql://beta:secret@neon.example.test/mailpulse?sslmode=require",
        AI_PROVIDER=None,
    )

    assert beta_settings.AI_PROVIDER == "disabled"

def test_production_defaults_to_disabled_ai_provider():
    production_settings = Settings(
        ENVIRONMENT="production",
        DATABASE_URL="postgresql://beta:secret@neon.example.test/mailpulse?sslmode=require",
        AI_PROVIDER=None,
    )

    assert production_settings.AI_PROVIDER == "disabled"

def test_gmail_integration_defaults_off_in_cloud_and_on_in_development():
    cloud_settings = Settings(
        ENVIRONMENT="production",
        DATABASE_URL="postgresql://beta:secret@neon.example.test/mailpulse?sslmode=require",
    )
    assert cloud_settings.gmail_integration_enabled is False
    assert Settings(ENVIRONMENT="development").gmail_integration_enabled is True


def test_gmail_integration_cannot_be_enabled_in_cloud():
    cloud_settings = Settings(
        ENVIRONMENT="production",
        DATABASE_URL="postgresql://beta:secret@neon.example.test/mailpulse?sslmode=require",
        GMAIL_INTEGRATION_ENABLED=True,
    )

    assert cloud_settings.gmail_integration_enabled is False


def test_ai_provider_defaults_to_disabled_instead_of_mock():
    assert Settings(ENVIRONMENT="development", AI_PROVIDER=None).AI_PROVIDER == "disabled"


def test_cloud_requires_remote_tls_postgresql_without_local_fallback():
    with pytest.raises(ValueError, match="DATABASE_URL must be configured"):
        Settings(ENVIRONMENT="production", DATABASE_URL=None)
    with pytest.raises(ValueError, match="remote PostgreSQL"):
        Settings(ENVIRONMENT="production", DATABASE_URL="sqlite:///./local.sqlite")
    with pytest.raises(ValueError, match="require PostgreSQL TLS"):
        Settings(
            ENVIRONMENT="production",
            DATABASE_URL="postgresql://user:secret@neon.example.test/mailpulse",
        )


def test_local_sql_server_configuration_remains_available():
    local_settings = Settings(ENVIRONMENT="development", DATABASE_URL=None)

    assert local_settings.SQLALCHEMY_DATABASE_URI.startswith("mssql+pyodbc://")


@pytest.mark.parametrize("scheme", ["postgres", "postgresql", "postgresql+psycopg2"])
def test_cloud_database_uses_installed_postgres_driver(scheme):
    from sqlalchemy import create_engine

    cloud_settings = Settings(
        ENVIRONMENT="production",
        DATABASE_URL=f"{scheme}://user:secret@neon.example.test/mailpulse?sslmode=require",
    )
    engine = create_engine(cloud_settings.SQLALCHEMY_DATABASE_URI)
    try:
        assert engine.dialect.driver == "psycopg2"
    finally:
        engine.dispose()


def test_local_gmail_and_ollama_can_be_enabled_explicitly():
    local_settings = Settings(
        ENVIRONMENT="development",
        DATABASE_URL="sqlite:///./local.sqlite",
        GMAIL_INTEGRATION_ENABLED=True,
        AI_PROVIDER="ollama",
        OLLAMA_BASE_URL="http://localhost:11434",
    )

    assert local_settings.gmail_integration_enabled is True
    assert local_settings.AI_PROVIDER == "ollama"
    assert local_settings.OLLAMA_BASE_URL == "http://localhost:11434"


def test_cloud_settings_require_an_https_frontend_origin():
    cloud_settings = Settings(
        ENVIRONMENT="production",
        DATABASE_URL="postgresql://beta:secret@neon.example.test/mailpulse?sslmode=require",
        FRONTEND_URL="",
    )

    with pytest.raises(RuntimeError, match="FRONTEND_URL must be configured"):
        cloud_settings.validate_private_beta_settings()


def test_cloud_cors_requires_at_least_one_https_origin():
    cloud_settings = Settings(
        ENVIRONMENT="production",
        DATABASE_URL="postgresql://beta:secret@neon.example.test/mailpulse?sslmode=require",
        FRONTEND_URL="",
        EXTRA_CORS_ORIGINS="",
    )

    with pytest.raises(RuntimeError, match="At least one HTTPS frontend origin"):
        cloud_settings.BACKEND_CORS_ORIGINS


def test_disabled_gmail_integration_returns_unavailable(monkeypatch):
    from fastapi import HTTPException

    from app.api.deps import require_gmail_integration

    monkeypatch.setattr(settings, "GMAIL_INTEGRATION_ENABLED", False)

    with pytest.raises(HTTPException) as exc_info:
        require_gmail_integration()

    assert exc_info.value.status_code == 503
    assert exc_info.value.detail["code"] == "GMAIL_INTEGRATION_UNAVAILABLE"


def test_cloud_disclosure_does_not_claim_gmail_data_access_when_disabled(monkeypatch):
    from app.core.beta import consent_disclosure

    monkeypatch.setattr(settings, "GMAIL_INTEGRATION_ENABLED", False)

    disclosure = consent_disclosure()

    assert disclosure["gmail_integration_enabled"] is False
    assert disclosure["gmail_data_scope"] == []


def test_cloud_ollama_requires_authenticated_https_endpoint():
    beta_settings = Settings(
        ENVIRONMENT="private-beta",
        DATABASE_URL="postgresql://beta:secret@neon.example.test/mailpulse?sslmode=require",
        AI_PROVIDER="ollama",
        OLLAMA_BASE_URL="https://ollama.example.test",
        FRONTEND_URL="https://beta.example.test",
        BETA_ALLOWED_EMAILS="one@beta.test,two@beta.test,three@beta.test",
        BETA_OPERATOR_NAME="Test operator",
        BACKEND_REGION="Singapore",
        BETA_DATABASE_PROVIDER="Render PostgreSQL",
        BETA_DATABASE_REGION="Singapore",
        BETA_SUBPROCESSORS="Google LLC,Render",
    )

    with pytest.raises(RuntimeError, match="OLLAMA_API_KEY"):
        beta_settings.validate_private_beta_settings()

    beta_settings.OLLAMA_API_KEY = "test-only-key"
    beta_settings.validate_private_beta_settings()
    beta_settings.OLLAMA_BASE_URL = "http://localhost:11434"
    with pytest.raises(RuntimeError, match="Cloud OLLAMA_BASE_URL must be an HTTPS endpoint"):
        beta_settings.validate_private_beta_settings()


def test_beta_allowlist_rejects_more_than_five_testers():
    with pytest.raises(ValueError, match="no more than five"):
        Settings(
            ENVIRONMENT="beta",
            DATABASE_URL="postgresql://beta:secret@neon.example.test/mailpulse?sslmode=require",
            AI_PROVIDER="ollama",
            BETA_ALLOWED_EMAILS="a@beta.test,b@beta.test,c@beta.test,d@beta.test,e@beta.test,f@beta.test",
        ).beta_allowed_emails
