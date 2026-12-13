from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect, text

from app.core.config import settings
from app.db.init_db import EXPECTED_TABLES


def _alembic_config():
    return Config(str(Path(__file__).parent / "alembic.ini"))


def test_initial_migration_creates_all_models_and_is_repeatable(tmp_path, monkeypatch):
    database_path = tmp_path / "empty.sqlite"
    database_url = f"sqlite:///{database_path.as_posix()}"
    monkeypatch.setattr(settings, "ENVIRONMENT", "development")
    monkeypatch.setattr(settings, "DATABASE_URL", database_url)

    command.upgrade(_alembic_config(), "head")
    command.upgrade(_alembic_config(), "head")
    command.check(_alembic_config())

    engine = create_engine(database_url)
    tables = set(inspect(engine).get_table_names())
    assert EXPECTED_TABLES.issubset(tables)
    assert len(EXPECTED_TABLES) == 21
    assert "alembic_version" in tables
    engine.dispose()


def test_initial_migration_refuses_existing_unversioned_database_without_changes(
    tmp_path, monkeypatch
):
    database_path = tmp_path / "existing.sqlite"
    database_url = f"sqlite:///{database_path.as_posix()}"
    engine = create_engine(database_url)
    with engine.begin() as connection:
        connection.execute(text("CREATE TABLE existing_marker (id INTEGER PRIMARY KEY)"))
    engine.dispose()

    monkeypatch.setattr(settings, "ENVIRONMENT", "development")
    monkeypatch.setattr(settings, "DATABASE_URL", database_url)

    with pytest.raises(RuntimeError, match="existing unversioned database"):
        command.upgrade(_alembic_config(), "head")

    engine = create_engine(database_url)
    assert set(inspect(engine).get_table_names()) == {"existing_marker"}
    engine.dispose()
