from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db
from app.middleware.logging_middleware import LoggingMiddleware

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Enterprise-grade production foundation for MailPulse AI"
)

# Middleware
app.add_middleware(LoggingMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from app.api.router import api_router

# API Routers
app.include_router(api_router, prefix="/api")
app.include_router(api_router, prefix="/api/v1")


@app.get("/health", tags=["System"])
def health_check(db: Session = Depends(get_db)):
    """Check API and database connectivity using a dialect-neutral query."""
    try:
        db.execute(text("SELECT 1"))
        return {
            "status": "healthy",
            "app": settings.PROJECT_NAME,
            "version": settings.VERSION,
            "database": {
                "connected": True,
                "dialect": db.get_bind().dialect.name,
            }
        }
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail={"status": "degraded", "database": {"connected": False}},
        ) from exc

@app.get("/", tags=["System"])
def root():
    return {
        "message": "Welcome to MailPulse AI API",
        "docs_url": "/docs",
        "health_check": "/health"
    }
