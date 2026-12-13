import pytest
from sqlalchemy import create_engine, inspect, text

from app.core.config import settings
from app.db import init_db


def test_cloud_init_bootstraps_empty_database_and_validates_restarts(
    tmp_path, monkeypatch
):
    engine = create_engine(f"sqlite:///{tmp_path / 'empty-cloud-db.sqlite'}")
    monkeypatch.setattr(init_db, "engine", engine)
    monkeypatch.setattr(settings, "ENVIRONMENT", "private-beta")

    init_db.init_database()
    assert init_db.EXPECTED_TABLES.issubset(set(inspect(engine).get_table_names()))
    assert len(init_db.EXPECTED_TABLES) == 21

    with engine.begin() as connection:
        connection.execute(text("CREATE TABLE deployment_probe (id INTEGER PRIMARY KEY)"))

    init_db.init_database()
    assert "deployment_probe" in inspect(engine).get_table_names()
    engine.dispose()


def test_cloud_init_does_not_mutate_nonempty_incomplete_database(
    tmp_path, monkeypatch
):
    engine = create_engine(f"sqlite:///{tmp_path / 'incomplete-cloud-db.sqlite'}")
    with engine.begin() as connection:
        connection.execute(text("CREATE TABLE existing_marker (id INTEGER PRIMARY KEY)"))

    monkeypatch.setattr(init_db, "engine", engine)
    monkeypatch.setattr(settings, "ENVIRONMENT", "private-beta")

    with pytest.raises(RuntimeError, match="no automatic migration was applied"):
        init_db.init_database()

    assert set(inspect(engine).get_table_names()) == {"existing_marker"}
    engine.dispose()
