import os
import urllib.parse
from typing import List, Optional
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "MailPulse AI"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    # Environment
    ENVIRONMENT: str = "development"
    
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
        origins = [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:3000",
        ]
        if self.FRONTEND_URL and self.FRONTEND_URL not in origins:
            origins.append(self.FRONTEND_URL)
        if self.EXTRA_CORS_ORIGINS:
            for o in self.EXTRA_CORS_ORIGINS.split(","):
                o = o.strip()
                if o and o not in origins:
                    origins.append(o)
        return origins

    # AI Engine Configuration
    AI_PROVIDER: str = "mock"  # "mock", "ollama" (local), "gemini"
    GEMINI_API_KEY: str = ""
    OPENAI_API_KEY: str = ""
    AI_MODEL_NAME: str = "gemini-1.5-flash"
    AI_TIMEOUT_SECONDS: int = 20

    # Local AI via Ollama (AI_PROVIDER=ollama)
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "qwen2.5:3b"
    OLLAMA_TIMEOUT_SECONDS: int = 120  # local models are slower than hosted APIs
    OLLAMA_NUM_CTX: int = 4096
    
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
