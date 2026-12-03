import pytest

from app.core.config import settings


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
