import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.base import BaseHTTPMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db
from app.middleware.logging_middleware import LoggingMiddleware


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Attach baseline defensive HTTP security headers to all API responses."""

    async def dispatch(self, request, call_next):
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        response.headers.setdefault(
            "Permissions-Policy",
            "camera=(), microphone=(self), geolocation=()",
        )
        if request.url.path.startswith(("/api/auth", "/api/v1/auth", "/api/google", "/api/v1/google")):
            response.headers["Cache-Control"] = "no-store"
            response.headers["Pragma"] = "no-cache"
            response.headers["Referrer-Policy"] = "no-referrer"
        return response


class OAuthCallbackAccessLogFilter(logging.Filter):
    def filter(self, record):
        if not record.args or len(record.args) < 3:
            return True
        args = list(record.args)
        request_target = str(args[2])
        request_path = request_target.split("?", 1)[0]
        if request_path.endswith("/google/callback"):
            args[2] = f"{request_path}?[redacted]"
            record.args = tuple(args)
        return True


logging.getLogger("uvicorn.access").addFilter(OAuthCallbackAccessLogFilter())

from app.api.router import api_router


def create_app() -> FastAPI:
    production = settings.ENVIRONMENT.strip().lower() in {
        "production",
        "prod",
        "beta",
        "private-beta",
    }
    @asynccontextmanager
    async def lifespan(_: FastAPI):
        settings.validate_private_beta_settings()
        yield

    application = FastAPI(
        title=settings.PROJECT_NAME,
        version=settings.VERSION,
        description="MailPulse AI API",
        docs_url=None if production else "/docs",
        redoc_url=None if production else "/redoc",
        openapi_url=None if production else "/openapi.json",
        lifespan=lifespan,
    )

    application.add_middleware(SecurityHeadersMiddleware)
    application.add_middleware(LoggingMiddleware)
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.BACKEND_CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    application.include_router(api_router, prefix="/api")
    application.include_router(api_router, prefix="/api/v1")

    @application.get("/health", tags=["System"])
    def health_check():
        return {"status": "healthy"}

    @application.get("/ready", tags=["System"])
    def readiness_check(db: Session = Depends(get_db)):
        try:
            db.execute(text("SELECT 1"))
            return {"status": "healthy"}
        except Exception as exc:
            raise HTTPException(
                status_code=503,
                detail={"status": "degraded"},
            ) from exc

    @application.get("/", tags=["System"])
    def root():
        response = {
            "message": "Welcome to MailPulse AI API",
            "health_check": "/health",
            "readiness_check": "/ready",
        }
        if not production:
            response["docs_url"] = "/docs"
        return response

    return application


app = create_app()
