from logging.config import fileConfig

from alembic import context
from sqlalchemy import create_engine, inspect, pool, text

from app.core.config import settings
from app.db.base import Base
import app.models  # noqa: F401

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = Base.metadata


def run_migrations_offline() -> None:
    context.configure(
        url=settings.SQLALCHEMY_DATABASE_URI,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
        compare_server_default=True,
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    connectable = create_engine(
        settings.SQLALCHEMY_DATABASE_URI,
        poolclass=pool.NullPool,
        pool_pre_ping=True,
    )

    with connectable.connect() as connection:
        inspector = inspect(connection)
        existing_tables = set(inspector.get_table_names())
        existing_views = set(inspector.get_view_names())
        has_version = "alembic_version" in existing_tables
        has_applied_revision = False
        if has_version:
            has_applied_revision = connection.execute(
                text("SELECT version_num FROM alembic_version LIMIT 1")
            ).first() is not None
        unversioned_objects = (existing_tables - {"alembic_version"}) | existing_views
        if unversioned_objects and not has_applied_revision:
            raise RuntimeError(
                "Refusing to apply migrations to an existing unversioned database. "
                "Back up and verify its schema before establishing an Alembic baseline."
            )
        connection.rollback()

        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,
            compare_server_default=True,
        )

        with context.begin_transaction():
            context.run_migrations()
    connectable.dispose()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
