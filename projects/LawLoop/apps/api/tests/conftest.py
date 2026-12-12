from __future__ import annotations

import os
import tempfile
from pathlib import Path
from typing import Generator

import pytest
from fastapi.testclient import TestClient

# Configure isolated test environment BEFORE importing app modules
_TEST_DIR = Path(tempfile.mkdtemp(prefix="lawloop_test_"))
os.environ["DATABASE_URL"] = f"sqlite:///{(_TEST_DIR / 'test.db').as_posix()}"
os.environ["STORAGE_PATH"] = (_TEST_DIR / "storage").as_posix()
os.environ["SECRET_KEY"] = "test-secret-key-at-least-32-bytes-long-for-jwt"
os.environ["GEMINI_API_KEY"] = ""
os.environ["RATE_LIMIT_REQUESTS_PER_MINUTE"] = "1000"

os.environ["APP_ENV"] = "test"

from app.core import config as _config  # noqa: E402
from app.core.config import get_settings  # noqa: E402

# Hermetic tests: never read the developer's .env (it may hold a real GEMINI_API_KEY,
# and blank env values deliberately fall back to file values).
_config.Settings.model_config["env_file"] = None
get_settings.cache_clear()

from app.core.database import Base, SessionLocal, engine  # noqa: E402
from app.main import create_app  # noqa: E402
from ai.prompts.registry import seed_default_prompts  # noqa: E402


@pytest.fixture(scope="function")
def client() -> Generator[TestClient, None, None]:
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_default_prompts(db)

    app = create_app()
    with TestClient(app) as tc:
        yield tc


@pytest.fixture
def tmp_storage_dir(tmp_path: Path) -> Path:
    d = tmp_path / "pdfs"
    d.mkdir(parents=True, exist_ok=True)
    return d
