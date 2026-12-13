"""
Database initialization & lightweight migration.

Strategy
--------
- `Base.metadata.create_all(checkfirst=True)` creates every table that is
  missing, using the correct DDL for the connected dialect (PostgreSQL or
  SQL Server).  No manual CREATE TABLE is needed.
- `_ensure_columns` runs after create_all and adds any *new* columns that
  were added to a model after the table was first created (i.e. alter-table
  migrations).  It is safe to run on every startup.
"""

import sys
import logging
from typing import Sequence

from sqlalchemy import inspect, text
from app.db.session import engine
from app.db.base import Base
from app.core.config import settings
import app.models  # noqa: F401 – registers all ORM models in metadata

log = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _dialect() -> str:
    return engine.dialect.name          # "postgresql" | "mssql"

def _is_postgres() -> bool:
    return _dialect() == "postgresql"

def _is_sqlite() -> bool:
    return _dialect() == "sqlite"


# ---------------------------------------------------------------------------
# Column-level migration helpers
# ---------------------------------------------------------------------------

# Each entry: (column_name, postgres_type, mssql_type)
# Only add columns here that were introduced AFTER the table was first shipped.
_EMAIL_DRAFTS_NEW_COLS: Sequence[tuple[str, str, str]] = [
    ("thread_id",       "VARCHAR(255)",                  "VARCHAR(255) NULL"),
    ("status",          "VARCHAR(50) DEFAULT 'local_draft' NOT NULL",
                        "VARCHAR(50) DEFAULT 'local_draft' NOT NULL"),
    ("source",          "VARCHAR(50) DEFAULT 'manual' NOT NULL",
                        "VARCHAR(50) DEFAULT 'manual' NOT NULL"),
    ("persona_id",      "INTEGER",                       "INT NULL"),
    ("ai_generated",    "BOOLEAN DEFAULT FALSE NOT NULL","BIT DEFAULT 0 NOT NULL"),
    ("sent_message_id", "VARCHAR(255)",                  "VARCHAR(255) NULL"),
    ("sent_at",         "TIMESTAMPTZ",                   "DATETIME2 NULL"),
]

_USERS_NEW_COLS: Sequence[tuple[str, str, str]] = [
    ("token_version", "INTEGER DEFAULT 0 NOT NULL", "INT DEFAULT 0 NOT NULL"),
    ("verification_code_hash", "VARCHAR(64)", "VARCHAR(64) NULL"),
    ("verification_registration_hash", "VARCHAR(64)", "VARCHAR(64) NULL"),
    ("verification_expires_at", "TIMESTAMPTZ", "DATETIME2 NULL"),
    ("verification_sent_at", "TIMESTAMPTZ", "DATETIME2 NULL"),
    ("password_reset_sent_at", "TIMESTAMPTZ", "DATETIME2 NULL"),
    ("verification_attempts", "INTEGER DEFAULT 0 NOT NULL", "INT DEFAULT 0 NOT NULL"),
    ("ai_processing_enabled", "BOOLEAN DEFAULT FALSE NOT NULL", "BIT DEFAULT 0 NOT NULL"),
]

_AI_CONSENT_EVENT_NEW_COLS: Sequence[tuple[str, str, str]] = [
    ("action", "VARCHAR(20) DEFAULT 'OPT_IN' NOT NULL", "VARCHAR(20) DEFAULT 'OPT_IN' NOT NULL"),
]


def _ensure_columns(table: str, new_cols: Sequence[tuple[str, str, str]]) -> None:
    """Add any missing columns to *table*.  Idempotent – safe to run every boot."""
    inspector = inspect(engine)

    if table not in inspector.get_table_names():
        log.debug("Table '%s' does not exist yet – create_all will create it.", table)
        return

    existing = {c["name"].lower() for c in inspector.get_columns(table)}
    pg = _is_postgres()
    sqlite = _is_sqlite()

    added: list[str] = []
    with engine.begin() as conn:
        for col_name, pg_type, ms_type in new_cols:
            if col_name.lower() in existing:
                continue
            col_type = pg_type if pg or sqlite else ms_type
            if pg:
                stmt = f"ALTER TABLE {table} ADD COLUMN IF NOT EXISTS {col_name} {col_type}"
            elif sqlite:
                stmt = f"ALTER TABLE {table} ADD COLUMN {col_name} {col_type}"
            else:
                stmt = f"ALTER TABLE {table} ADD {col_name} {col_type}"
            conn.execute(text(stmt))
            added.append(col_name)

    if added:
        log.info("Migration – added column(s) to '%s': %s", table, ", ".join(added))


def _ensure_mssql_fk_and_indexes() -> None:
    """SQL Server only: add FK + indexes that SQLAlchemy cannot infer from
    existing tables (they exist in the model but were not created at table-
    creation time because the table pre-existed)."""
    if _dialect() != "mssql":
        return  # Other dialects: create_all handles model metadata.

    with engine.begin() as conn:
        # FK: email_drafts.persona_id → personas.id
        fk_exists = conn.execute(text(
            "SELECT COUNT(*) FROM sys.foreign_keys "
            "WHERE name = 'fk_email_drafts_persona'"
        )).scalar()
        if not fk_exists:
            log.info("Migration – adding FK 'fk_email_drafts_persona'")
            conn.execute(text(
                "ALTER TABLE email_drafts "
                "ADD CONSTRAINT fk_email_drafts_persona "
                "FOREIGN KEY (persona_id) REFERENCES personas(id) "
                "ON DELETE NO ACTION"
            ))

        # Indexes
        for idx_name, col in [
            ("ix_email_drafts_thread_id",  "thread_id"),
            ("ix_email_drafts_status",      "status"),
            ("ix_email_drafts_persona_id",  "persona_id"),
        ]:
            idx_exists = conn.execute(text(
                f"SELECT COUNT(*) FROM sys.indexes WHERE name = '{idx_name}'"
            )).scalar()
            if not idx_exists:
                log.info("Migration – creating index '%s'", idx_name)
                conn.execute(text(
                    f"CREATE INDEX {idx_name} ON email_drafts({col})"
                ))


def _verify_security_indexes() -> None:
    required = {
        "uq_connected_accounts_provider_subject",
        "uq_connected_accounts_user_default",
    }
    indexes = {
        index["name"]
        for index in inspect(engine).get_indexes("connected_accounts")
        if index.get("name")
    }
    missing = required - indexes
    if missing:
        log.error(
            "Required security index(es) missing: %s. Run migrate_security_package_a.py "
            "preflight and apply it only after resolving any conflicts.",
            ", ".join(sorted(missing)),
        )
        sys.exit(1)


def _verify_schema_without_mutation() -> None:
    """Validate a cloud database without creating or altering existing objects."""
    inspector = inspect(engine)
    actual_tables = set(inspector.get_table_names())
    missing_tables = EXPECTED_TABLES - actual_tables
    missing_columns: dict[str, set[str]] = {}

    for table_name in EXPECTED_TABLES & actual_tables:
        expected = set(Base.metadata.tables[table_name].columns.keys())
        actual = {column["name"] for column in inspector.get_columns(table_name)}
        if expected - actual:
            missing_columns[table_name] = expected - actual

    if missing_tables or missing_columns:
        details = []
        if missing_tables:
            details.append(f"missing tables: {', '.join(sorted(missing_tables))}")
        if missing_columns:
            details.append(
                "missing columns: "
                + "; ".join(
                    f"{table} ({', '.join(sorted(columns))})"
                    for table, columns in sorted(missing_columns.items())
                )
            )
        raise RuntimeError(
            "Cloud database schema is incomplete; no automatic migration was applied ("
            + "; ".join(details)
            + ")."
        )


# ---------------------------------------------------------------------------
# Public entry-point
# ---------------------------------------------------------------------------

EXPECTED_TABLES = frozenset({
    "users",
    "connected_accounts",
    "email_threads",
    "email_messages",
    "email_attachments",
    "email_labels",
    "email_message_labels",
    "email_drafts",
    "sync_states",
    "refresh_tokens",
    "audit_logs",
    "oauth_transactions",
    "google_identities",
    "registration_invite_uses",
    "email_analysis",
    "extracted_actions",
    "deadlines",
    "personas",
    "beta_consents",
    "beta_feedback",
    "ai_processing_consent_events",
})


def init_database() -> None:
    """Bootstrap an empty cloud database; never mutate an existing cloud schema.

    Local development retains the existing additive initialization behavior.
    """
    db_type = "PostgreSQL" if _is_postgres() else ("SQLite" if _is_sqlite() else "SQL Server")
    log.info("=== Database init — %s ===", db_type)

    if settings.is_cloud_environment:
        existing_tables = set(inspect(engine).get_table_names())
        if not existing_tables:
            log.warning("Cloud database is empty; bootstrapping the initial schema.")
            Base.metadata.create_all(bind=engine, checkfirst=True)
        else:
            log.info("Cloud database is non-empty; skipping all schema-changing operations.")

        _verify_schema_without_mutation()
        _verify_security_indexes()
        log.info(
            "All %d required tables are present and validated without schema changes.",
            len(EXPECTED_TABLES),
        )
        return

    # 1. Create any missing tables (checkfirst=True → no error if table exists)
    Base.metadata.create_all(bind=engine, checkfirst=True)
    log.info("create_all complete.")

    # 2. Add any new columns to existing tables
    _ensure_columns("users", _USERS_NEW_COLS)
    _ensure_columns("email_drafts", _EMAIL_DRAFTS_NEW_COLS)
    _ensure_columns("ai_processing_consent_events", _AI_CONSENT_EVENT_NEW_COLS)

    # 3. SQL Server: ensure FK + indexes on pre-existing tables
    _ensure_mssql_fk_and_indexes()

    # 4. Require the manually preflighted identity ownership constraints.
    _verify_security_indexes()

    # 5. Verify all expected tables are present
    actual_tables = set(inspect(engine).get_table_names())
    missing = EXPECTED_TABLES - actual_tables
    if missing:
        log.error("Missing tables after init: %s", missing)
        sys.exit(1)

    log.info(
        "All %d required tables are present. Database ready.",
        len(EXPECTED_TABLES),
    )


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(levelname)s  %(message)s")
    init_database()
