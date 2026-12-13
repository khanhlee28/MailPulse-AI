from typing import Generator
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker, Session
from app.core.config import settings

# Keep the cloud PostgreSQL pool conservative for Neon Free. Detect the actual
# dialect so local SQL Server and test SQLite do not receive psycopg options.
_database_uri = settings.SQLALCHEMY_DATABASE_URI
_database_backend = make_url(_database_uri).get_backend_name()
_is_postgres = _database_backend == "postgresql"
_is_sqlite = _database_backend == "sqlite"

if _is_postgres:
    engine = create_engine(
        _database_uri,
        pool_pre_ping=True,
        pool_size=3,
        max_overflow=2,       # max 5 total connections per backend process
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
