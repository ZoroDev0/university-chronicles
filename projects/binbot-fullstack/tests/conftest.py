"""Pytest fixtures providing isolated persistent SQLite databases and FastAPI TestClient."""
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app import database as db_module  # noqa: E402
from app.main import app  # noqa: E402
from app.seed import seed_database  # noqa: E402


@pytest.fixture()
def test_db_url(tmp_path: Path) -> str:
    db_file = tmp_path / "binbot_test.db"
    return f"sqlite:///{db_file.as_posix()}"


@pytest.fixture()
def db_session(test_db_url: str):
    db_module.configure_database(test_db_url)
    db_module.init_db()
    session = db_module.SessionLocal()
    seed_database(session, force_reset=True)
    try:
        yield session
    finally:
        session.close()


@pytest.fixture()
def api_client(test_db_url: str):
    db_module.configure_database(test_db_url)
    db_module.init_db()
    with db_module.SessionLocal() as session:
        seed_database(session, force_reset=True)
    with TestClient(app) as client:
        yield client
