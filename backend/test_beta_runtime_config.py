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


def test_private_beta_defaults_to_real_ollama_provider():
    beta_settings = Settings(ENVIRONMENT="beta", AI_PROVIDER=None)

    assert beta_settings.AI_PROVIDER == "ollama"


def test_beta_allowlist_rejects_more_than_five_testers():
    beta_settings = Settings(
        ENVIRONMENT="beta",
        AI_PROVIDER="ollama",
        BETA_ALLOWED_EMAILS="a@beta.test,b@beta.test,c@beta.test,d@beta.test,e@beta.test,f@beta.test",
    )

    with pytest.raises(ValueError, match="no more than five"):
        beta_settings.beta_allowed_emails
