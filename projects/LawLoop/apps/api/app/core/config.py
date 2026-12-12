from __future__ import annotations

import logging
from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

logger = logging.getLogger("lawloop.config")

# apps/api/app/core/config.py -> repository root is four levels up locally;
# inside Docker containers (e.g. /app), fall back safely to _API_DIR.
_API_DIR = Path(__file__).resolve().parents[2]
_REPO_ROOT = _API_DIR.parents[1] if len(_API_DIR.parents) > 1 else _API_DIR

# The root .env is the single source of truth for local development. An
# apps/api/.env (if present) overrides it. Real process environment variables
# (Railway, Docker, CI) always take precedence over both files.
_ENV_FILES = (str(_REPO_ROOT / ".env"), str(_API_DIR / ".env"))

INSECURE_DEFAULT_SECRET = "lawloop-dev-secret-key-change-immediately-in-production-64bytes"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=_ENV_FILES,
        env_file_encoding="utf-8",
        extra="ignore",
        populate_by_name=True,
        # `KEY=` (blank) in .env or the environment means "use the default", so a
        # copied .env.example with empty values never crashes startup.
        env_ignore_empty=True,
    )

    app_name: str = Field(default="LawLoop", alias="APP_NAME")
    app_env: str = Field(default="development", alias="APP_ENV")  # development | test | production
    secret_key: str = Field(default=INSECURE_DEFAULT_SECRET, alias="SECRET_KEY")
    access_token_expire_minutes: int = Field(default=1440 * 7, alias="ACCESS_TOKEN_EXPIRE_MINUTES")
    cors_origins: str = Field(default="http://localhost:3000", alias="CORS_ORIGINS")

    # Authentication
    allow_registration: bool = Field(default=True, alias="ALLOW_REGISTRATION")
    session_cookie_name: str = Field(default="lawloop_session", alias="SESSION_COOKIE_NAME")
    # lax works for the recommended same-origin setup (web proxies /api to the API).
    # Use "none" (+ HTTPS) only if the browser talks to the API on a different site.
    cookie_samesite: str = Field(default="lax", alias="COOKIE_SAMESITE")
    cookie_secure: bool | None = Field(default=None, alias="COOKIE_SECURE")
    cookie_domain: str = Field(default="", alias="COOKIE_DOMAIN")

    # Database: SQLite fallback only for quick local experiments; use PostgreSQL otherwise.
    database_url: str = Field(default="sqlite:///./lawloop_local.db", alias="DATABASE_URL")

    # Google Gemini (backend-only). The ONLY place model ids are configured.
    gemini_api_key: str = Field(default="", alias="GEMINI_API_KEY")
    gemini_model: str = Field(default="gemini-3.5-flash", alias="GEMINI_MODEL")
    # Optional comma-separated list of additional models users may pick per conversation.
    gemini_allowed_models: str = Field(default="", alias="GEMINI_ALLOWED_MODELS")
    embedding_model: str = Field(default="gemini-embedding-001", alias="EMBEDDING_MODEL")
    embedding_dimensions: int = Field(default=768, alias="EMBEDDING_DIMENSIONS")
    gemini_timeout_seconds: int = Field(default=90, alias="GEMINI_TIMEOUT_SECONDS")
    # When no document is in scope, answer general questions (clearly labelled as ungrounded).
    enable_general_chat: bool = Field(default=True, alias="ENABLE_GENERAL_CHAT")
    # Application-side daily cap on Gemini requests (0 = no cap). An administrator can override
    # it at runtime from Settings; it is a LawLoop budget, never Google's account quota.
    ai_daily_request_budget: int = Field(default=0, alias="AI_DAILY_REQUEST_BUDGET")
    # Kill switch for every live Gemini request (embeddings included). With it off, uploads
    # still process locally with PyMuPDF and retrieval falls back to lexical search.
    ai_calls_enabled: bool = Field(default=True, alias="AI_CALLS_ENABLED")
    # Automated tests make zero live Gemini calls unless this is explicitly enabled.
    allow_live_ai_in_tests: bool = Field(default=False, alias="LAWLOOP_ALLOW_LIVE_AI_IN_TESTS")

    # Storage (Railway volume mount in production)
    storage_path: str = Field(default="./storage", alias="STORAGE_PATH")
    max_upload_size: int = Field(default=26_214_400, alias="MAX_UPLOAD_SIZE")  # 25 MB

    # RAG & validation
    rag_top_k: int = Field(default=6, alias="RAG_TOP_K")
    rag_min_similarity: float = Field(default=0.25, alias="RAG_MIN_SIMILARITY")
    confidence_review_threshold: float = Field(default=0.75, alias="CONFIDENCE_REVIEW_THRESHOLD")
    rate_limit_requests_per_minute: int = Field(default=120, alias="RATE_LIMIT_REQUESTS_PER_MINUTE")

    @property
    def is_production(self) -> bool:
        return self.app_env.lower() == "production"

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def available_models(self) -> List[str]:
        models = [self.gemini_model]
        for m in self.gemini_allowed_models.split(","):
            m = m.strip()
            if m and m not in models:
                models.append(m)
        return models

    @property
    def effective_cookie_secure(self) -> bool:
        if self.cookie_secure is not None:
            return self.cookie_secure
        return self.is_production or self.cookie_samesite.lower() == "none"

    @property
    def normalized_database_url(self) -> str:
        url = self.database_url
        # Railway supplies postgres:// or postgresql://; SQLAlchemy psycopg3 needs postgresql+psycopg://
        if url.startswith("postgres://"):
            return url.replace("postgres://", "postgresql+psycopg://", 1)
        if url.startswith("postgresql://") and "+psycopg" not in url:
            return url.replace("postgresql://", "postgresql+psycopg://", 1)
        return url

    @property
    def storage_dir(self) -> Path:
        path = Path(self.storage_path)
        if not path.is_absolute():
            path = (_API_DIR / path).resolve()
        path.mkdir(parents=True, exist_ok=True)
        return path

    @property
    def gemini_key_present(self) -> bool:
        return bool(self.gemini_api_key and self.gemini_api_key.strip())

    @property
    def gemini_configured(self) -> bool:
        """True when live Gemini calls may be made: a key is present and calls are enabled."""
        return self.gemini_key_present and self.ai_calls_enabled

    def validate_for_startup(self) -> List[str]:
        """Return configuration warnings; raise for settings that are unsafe in production."""
        warnings: List[str] = []
        weak_secret = self.secret_key == INSECURE_DEFAULT_SECRET or len(self.secret_key) < 32
        if self.is_production:
            problems = []
            if weak_secret:
                problems.append("SECRET_KEY must be set to a random value of at least 32 characters.")
            if self.normalized_database_url.startswith("sqlite"):
                problems.append("DATABASE_URL must point to PostgreSQL in production.")
            if problems:
                raise RuntimeError("Unsafe production configuration: " + " ".join(problems))
        elif weak_secret:
            warnings.append("SECRET_KEY is using an insecure development default.")
        if not self.gemini_configured:
            warnings.append(
                "GEMINI_API_KEY is empty: document upload and lexical search work, "
                "but AI answers are disabled until a key is configured."
            )
        if self.cookie_samesite.lower() not in ("lax", "strict", "none"):
            raise RuntimeError("COOKIE_SAMESITE must be one of: lax, strict, none.")
        return warnings


@lru_cache
def get_settings() -> Settings:
    return Settings()
