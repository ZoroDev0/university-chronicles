from __future__ import annotations

import logging
from typing import Generator

from sqlalchemy import create_engine, event, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import get_settings

logger = logging.getLogger("lawloop.database")


class Base(DeclarativeBase):
    pass


settings = get_settings()
_db_url = settings.normalized_database_url
# timeout: wait up to 30s for another writer instead of failing at once (default 5s).
_connect_args = {"check_same_thread": False, "timeout": 30} if _db_url.startswith("sqlite") else {}

engine = create_engine(
    _db_url,
    connect_args=_connect_args,
    pool_pre_ping=True,
    future=True,
)

if _db_url.startswith("sqlite"):

    @event.listens_for(engine, "connect")
    def _sqlite_fk_pragma(dbapi_conn, _record):  # enforce ON DELETE CASCADE / SET NULL like PostgreSQL
        cur = dbapi_conn.cursor()
        cur.execute("PRAGMA foreign_keys=ON")
        # WAL lets reads proceed while a write is in progress (one writer at a time still).
        # In-memory databases do not support WAL; SQLite silently keeps their mode.
        cur.execute("PRAGMA journal_mode=WAL")
        cur.execute("PRAGMA busy_timeout=30000")
        cur.close()


SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False,
    expire_on_commit=False,
    class_=Session,
)

_PGVECTOR_AVAILABLE: bool = False


def detect_and_init_pgvector() -> bool:
    """Detect whether PostgreSQL pgvector is available and enable it safely.

    If pgvector is unavailable (or running on SQLite in tests), LawLoop
    gracefully falls back to exact cosine similarity over normalized JSON vectors.
    """
    global _PGVECTOR_AVAILABLE
    if _db_url.startswith("sqlite"):
        _PGVECTOR_AVAILABLE = False
        return False

    try:
        with engine.begin() as conn:
            res = conn.execute(
                text(
                    "SELECT 1 FROM pg_available_extensions WHERE name = 'vector'"
                )
            ).scalar()
            if res:
                conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
                _PGVECTOR_AVAILABLE = True
                logger.info("pgvector extension enabled on PostgreSQL.")
            else:
                _PGVECTOR_AVAILABLE = False
                logger.warning(
                    "pgvector extension not available on this PostgreSQL instance; "
                    "using deterministic Python cosine similarity fallback."
                )
    except Exception as exc:
        _PGVECTOR_AVAILABLE = False
        logger.warning(
            "Could not initialize pgvector (%s); using Python cosine similarity fallback.",
            exc,
        )
    return _PGVECTOR_AVAILABLE


def is_pgvector_enabled() -> bool:
    return _PGVECTOR_AVAILABLE


def run_migrations() -> None:
    """Apply Alembic migrations programmatically (idempotent; safe to run on every start)."""
    from pathlib import Path

    from alembic import command
    from alembic.config import Config

    api_dir = Path(__file__).resolve().parents[2]
    cfg = Config(str(api_dir / "alembic.ini"))
    cfg.set_main_option("script_location", str(api_dir / "migrations"))
    command.upgrade(cfg, "head")


def init_db(auto_migrate: bool = True) -> None:
    """Bring the schema to the latest revision and configure the optional pgvector column."""
    import app.models.entities  # noqa: F401

    detect_and_init_pgvector()
    if auto_migrate:
        run_migrations()
    else:
        Base.metadata.create_all(bind=engine)

    if _PGVECTOR_AVAILABLE:
        dims = settings.embedding_dimensions
        try:
            with engine.begin() as conn:
                conn.execute(
                    text(
                        f"ALTER TABLE embeddings ADD COLUMN IF NOT EXISTS embedding_vector vector({dims})"
                    )
                )
                conn.execute(
                    text(
                        "CREATE INDEX IF NOT EXISTS ix_embeddings_vector_cosine "
                        "ON embeddings USING hnsw (embedding_vector vector_cosine_ops)"
                    )
                )
        except Exception as exc:
            logger.warning("Optional pgvector column/index setup skipped: %s", exc)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
