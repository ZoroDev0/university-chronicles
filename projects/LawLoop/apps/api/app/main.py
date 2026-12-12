from __future__ import annotations

import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from ai.prompts.registry import seed_default_prompts
from app.core.config import get_settings
from sqlalchemy import text

from app.core.database import SessionLocal, engine, init_db, is_pgvector_enabled
from app.core.rate_limit import RateLimitMiddleware
from app.routes import (
    analytics,
    assistant,
    auth,
    clauses,
    conversations,
    documents,
    evaluation,
    prompts,
    reviews,
    usage,
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("lawloop.api")


def _storage_writable(path) -> bool:
    try:
        probe = path / ".write-probe"
        probe.write_text("ok", encoding="utf-8")
        probe.unlink()
        return True
    except OSError:
        return False


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    for warning in settings.validate_for_startup():  # raises on unsafe production config
        logger.warning(warning)
    settings.storage_dir.mkdir(parents=True, exist_ok=True)
    init_db(auto_migrate=os.environ.get("LAWLOOP_AUTO_MIGRATE", "true").lower() != "false")
    with SessionLocal() as db:
        seed_default_prompts(db)
    logger.info(
        "LawLoop API started (env=%s, model=%s, gemini_configured=%s, pgvector=%s)",
        settings.app_env,
        settings.gemini_model,
        settings.gemini_configured,
        is_pgvector_enabled(),
    )
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="LawLoop API",
        version="2.0.0",
        description="Document-grounded legal intelligence with conversation-scoped RAG and evidence validation.",
        lifespan=lifespan,
        docs_url=None if settings.is_production else "/docs",
        redoc_url=None,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization"],
    )
    app.add_middleware(RateLimitMiddleware)

    for module in (auth, conversations, documents, clauses, assistant, reviews, prompts, evaluation, analytics, usage):
        app.include_router(module.router)

    def _database_ok() -> bool:
        try:
            with engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            return True
        except Exception:
            return False

    def _health() -> dict:
        db_ok = _database_ok()
        return {
            "status": "ok" if db_ok else "degraded",
            "database_ok": db_ok,
            "gemini_key_present": settings.gemini_key_present,
            "ai_calls_enabled": settings.ai_calls_enabled,
            "service": "lawloop-api",
            "environment": settings.app_env,
            "gemini_configured": settings.gemini_configured,
            "gemini_model": settings.gemini_model,
            "available_models": settings.available_models,
            "embedding_model": settings.embedding_model,
            "vector_backend": "pgvector" if is_pgvector_enabled() else "python_cosine_fallback",
            "database": settings.normalized_database_url.split(":", 1)[0].split("+", 1)[0],
            "storage_writable": _storage_writable(settings.storage_dir),
            "general_chat_enabled": settings.enable_general_chat,
            "registration_enabled": settings.allow_registration,
        }

    # /health for Railway health checks; /api/health for the web app (proxied same-origin).
    app.get("/health", tags=["health"])(_health)
    app.get("/api/health", tags=["health"])(_health)
    return app


app = create_app()
