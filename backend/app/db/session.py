from typing import Generator
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session
from app.core.config import settings

# Supabase / Render free PostgreSQL allows ~20 connections max.
# Keep pool small to avoid "too many connections" errors. Detect the actual
# dialect so test databases (for example SQLite) do not receive psycopg options.
_database_uri = settings.SQLALCHEMY_DATABASE_URI
_is_postgres = _database_uri.startswith(("postgresql://", "postgres://"))
_is_sqlite = _database_uri.startswith("sqlite:")

if _is_postgres:
    engine = create_engine(
        _database_uri,
        pool_pre_ping=True,
        pool_size=3,
        max_overflow=7,       # max 10 total connections
        pool_recycle=1800,    # recycle connections every 30 min
        pool_timeout=30,
        connect_args={
            "keepalives": 1,
            "keepalives_idle": 30,
            "keepalives_interval": 10,
            "keepalives_count": 5,
        },
        echo=False
    )
elif _is_sqlite:
    engine = create_engine(
        _database_uri,
        pool_pre_ping=True,
        connect_args={"check_same_thread": False},
        echo=False,
    )
else:
    # Local SQL Server — original pool settings
    engine = create_engine(
        _database_uri,
        pool_pre_ping=True,
        pool_size=10,
        max_overflow=20,
        echo=False
    )

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db() -> Generator[Session, None, None]:
    """Dependency that provides a SQLAlchemy database session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
