import os
import json
import urllib.parse
from typing import List, Optional
from pydantic import model_validator
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "MailPulse AI"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    # Environment
    ENVIRONMENT: str = "development"
    DEMO_LOGIN_ENABLED: bool = False
    DEMO_USER_EMAIL: str = ""
    REGISTRATION_INVITES_JSON: str = "[]"
    BETA_ALLOWED_EMAILS: str = ""
    BETA_OPERATOR_NAME: str = ""
    BETA_CONTACT_EMAIL: str = ""
    BETA_DATABASE_PROVIDER: str = ""
    BETA_DATABASE_REGION: str = ""
    BACKEND_REGION: str = ""
    BETA_SUBPROCESSORS: str = ""
    BETA_RETENTION_DAYS: int = 30
    PASSWORD_RESET_TEST_MODE: bool = False
    TRUSTED_PROXY_IPS: str = ""
    
    # ─── PostgreSQL (Supabase / Render) ───────────────────────────────────────
    # Set this on Render/Supabase. Format:
    #   postgresql://user:password@host:5432/dbname
    DATABASE_URL: Optional[str] = None

    # ─── SQL Server (local dev fallback) ─────────────────────────────────────
    SQL_SERVER: str = ".\\SQLEXPRESS"
    SQL_DATABASE: str = "mailpulse_db"
    ODBC_DRIVER: str = "ODBC Driver 17 for SQL Server"
    USE_TRUSTED_CONNECTION: bool = True
    SQL_USER: str = ""
    SQL_PASSWORD: str = ""
    
    # Security & Tokens
    JWT_SECRET_KEY: str = ""
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    # Fernet Encryption Key for OAuth Tokens
    TOKEN_ENCRYPTION_KEY: str = ""
    
    # Google OAuth 2.0
    GOOGLE_CLIENT_ID: str = ""
    GOOGLE_CLIENT_SECRET: str = ""
    GOOGLE_REDIRECT_URI: str = "http://localhost:8000/api/google/callback"
    FRONTEND_URL: str = "http://localhost:5173"
    
    # CORS — auto-includes localhost + any EXTRA_CORS_ORIGINS from env
    EXTRA_CORS_ORIGINS: str = ""  # comma-separated, set on Render

    @property
    def BACKEND_CORS_ORIGINS(self) -> List[str]:
        local_origins = [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:3000",
        ]
        production = self.ENVIRONMENT.strip().lower() in {
            "production",
            "prod",
            "beta",
            "private-beta",
        }
        origins = [] if production else local_origins.copy()
        configured_origins = [self.FRONTEND_URL, *self.EXTRA_CORS_ORIGINS.split(",")]

        for configured in configured_origins:
            origin = configured.strip().rstrip("/")
            if not origin:
                continue
            if production:
                parsed = urllib.parse.urlsplit(origin)
                if (
                    parsed.scheme != "https"
                    or not parsed.netloc
                    or parsed.hostname in {"localhost", "127.0.0.1", "::1"}
                    or parsed.path
                    or parsed.query
                    or parsed.fragment
                ):
                    raise RuntimeError(
                        "Production CORS origins must be HTTPS origins without paths or localhost."
                    )
            if origin not in origins:
                origins.append(origin)
        return origins

    # AI Engine Configuration
    AI_PROVIDER: Optional[str] = None  # defaults to Ollama in private beta, mock in development
    AI_TIMEOUT_SECONDS: int = 20

    # Local AI via Ollama (AI_PROVIDER=ollama)
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_API_KEY: Optional[str] = None
    OLLAMA_MODEL: str = "qwen2.5:3b"
    OLLAMA_TIMEOUT_SECONDS: int = 120  # local models are slower than hosted APIs
    OLLAMA_NUM_CTX: int = 4096

    @model_validator(mode="after")
    def set_default_ai_provider(self):
        if not self.AI_PROVIDER:
            self.AI_PROVIDER = "ollama" if self.is_private_beta else "mock"
        self.AI_PROVIDER = self.AI_PROVIDER.strip().lower()
        return self

    @property
    def is_private_beta(self) -> bool:
        return self.ENVIRONMENT.strip().lower() in {"beta", "private-beta"}

    @property
    def beta_allowed_emails(self) -> List[str]:
        emails = [
            email.strip().lower()
            for email in self.BETA_ALLOWED_EMAILS.split(",")
            if email.strip()
        ]
        if len(emails) > 5:
            raise ValueError("BETA_ALLOWED_EMAILS must contain no more than five email addresses.")
        if len(set(emails)) != len(emails):
            raise ValueError("BETA_ALLOWED_EMAILS cannot contain duplicate email addresses.")
        if any("@" not in email or email.startswith("@") or email.endswith("@") for email in emails):
            raise ValueError("BETA_ALLOWED_EMAILS contains an invalid email address.")
        return emails

    def validate_private_beta_settings(self) -> None:
        if not self.is_private_beta:
            return
        if not 3 <= len(self.beta_allowed_emails) <= 5:
            raise RuntimeError("BETA_ALLOWED_EMAILS must contain between three and five testers.")
        if any(email.endswith("@example.com") for email in self.beta_allowed_emails):
            raise RuntimeError("Replace the example addresses in BETA_ALLOWED_EMAILS before deployment.")
        try:
            invite_entries = json.loads(self.REGISTRATION_INVITES_JSON)
        except json.JSONDecodeError as exc:
            raise RuntimeError("REGISTRATION_INVITES_JSON must contain valid JSON.") from exc
        if not isinstance(invite_entries, list):
            raise RuntimeError("REGISTRATION_INVITES_JSON must be a JSON list.")
        invite_emails = {
            str(entry.get("email", "")).strip().lower()
            for entry in invite_entries
            if isinstance(entry, dict)
        }
        if not invite_emails.issubset(set(self.beta_allowed_emails)):
            raise RuntimeError("Every registration invite email must also be in BETA_ALLOWED_EMAILS.")
        if self.AI_PROVIDER != "ollama":
            raise RuntimeError(
                "Private Beta currently supports only AI_PROVIDER=ollama; mock and unknown providers are not allowed."
            )
        parsed = urllib.parse.urlsplit(self.OLLAMA_BASE_URL)
        if (
            parsed.scheme != "https"
            or not parsed.netloc
            or parsed.hostname in {"localhost", "127.0.0.1", "::1"}
        ):
            raise RuntimeError(
                "Private Beta OLLAMA_BASE_URL must be an HTTPS URL for a reachable, non-local Ollama server."
            )
        if not self.BETA_OPERATOR_NAME.strip():
            raise RuntimeError("BETA_OPERATOR_NAME must identify the Private Beta operator.")
        if not self.BACKEND_REGION.strip() or not self.BETA_SUBPROCESSORS.strip():
            raise RuntimeError(
                "BACKEND_REGION and BETA_SUBPROCESSORS must be configured for the consent disclosure."
            )
        if not self.BETA_DATABASE_PROVIDER.strip() or not self.BETA_DATABASE_REGION.strip():
            raise RuntimeError(
                "BETA_DATABASE_PROVIDER and BETA_DATABASE_REGION must identify the isolated beta database."
            )
        disclosure_values = (
            self.BETA_OPERATOR_NAME,
            self.BACKEND_REGION,
            self.BETA_DATABASE_PROVIDER,
            self.BETA_DATABASE_REGION,
            self.BETA_SUBPROCESSORS,
            self.OLLAMA_BASE_URL,
        )
        if any("replace_with" in value.lower() for value in disclosure_values):
            raise RuntimeError("Replace all Private Beta disclosure placeholders before deployment.")
        if not 14 <= self.BETA_RETENTION_DAYS <= 30:
            raise RuntimeError("BETA_RETENTION_DAYS must be between 14 and 30.")
    
    @property
    def SQLALCHEMY_DATABASE_URI(self) -> str:
        """Return PostgreSQL URI if DATABASE_URL is set, else fall back to SQL Server (local dev)."""
        if self.DATABASE_URL:
            # Supabase gives postgres:// — SQLAlchemy needs postgresql://
            url = self.DATABASE_URL
            if url.startswith("postgres://"):
                url = url.replace("postgres://", "postgresql://", 1)
            return url

        # ── Local dev: SQL Server via pyodbc ──────────────────────────────────
        try:
            import urllib.parse as _up
            if self.USE_TRUSTED_CONNECTION:
                conn = (
                    f"DRIVER={{{self.ODBC_DRIVER}}};"
                    f"SERVER={self.SQL_SERVER};"
                    f"DATABASE={self.SQL_DATABASE};"
                    f"Trusted_Connection=yes;"
                    f"TrustServerCertificate=yes;"
                )
            else:
                conn = (
                    f"DRIVER={{{self.ODBC_DRIVER}}};"
                    f"SERVER={self.SQL_SERVER};"
                    f"DATABASE={self.SQL_DATABASE};"
                    f"UID={self.SQL_USER};"
                    f"PWD={self.SQL_PASSWORD};"
                    f"TrustServerCertificate=yes;"
                )
            return f"mssql+pyodbc:///?odbc_connect={_up.quote_plus(conn)}"
        except Exception:
            raise RuntimeError(
                "No DATABASE_URL set and SQL Server config is missing. "
                "Set DATABASE_URL=postgresql://... in your environment."
            )

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True
        extra = "allow"

settings = Settings()
