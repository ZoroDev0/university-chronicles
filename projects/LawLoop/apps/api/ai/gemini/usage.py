"""Observed Gemini usage and the optional application-side request budget.

Every request LawLoop sends to Gemini is written to ``ai_usage_events`` with the token
counts Google returned in ``usage_metadata``. That is the application's *observed*
usage. It is deliberately kept separate from:

* the administrator's **demonstration budget** (a LawLoop setting, enforced here), and
* Google's **account quota / rate limits**, which the Gemini API does not expose
  programmatically. Those live in Google AI Studio and are never estimated or faked.
"""
from __future__ import annotations

import logging
from datetime import datetime, time, timezone
from typing import Optional

from sqlalchemy import func, select

logger = logging.getLogger("lawloop.gemini.usage")

BUDGET_KEY = "ai_budget"


def _today_start() -> datetime:
    now = datetime.now(timezone.utc)
    return datetime.combine(now.date(), time.min, tzinfo=timezone.utc)


def configured_daily_budget(db) -> Optional[int]:
    """Daily request budget: the admin setting if present, else AI_DAILY_REQUEST_BUDGET. None = no budget."""
    from app.core.config import get_settings
    from app.models.entities import AppSetting

    row = db.get(AppSetting, BUDGET_KEY)
    if row is not None and isinstance(row.value, dict) and "daily_requests" in row.value:
        value = row.value.get("daily_requests")
        return int(value) if value else None
    env_value = get_settings().ai_daily_request_budget
    return env_value if env_value > 0 else None


def requests_today(db) -> int:
    from app.models.entities import AIUsageEvent

    return int(
        db.scalar(select(func.count()).select_from(AIUsageEvent).where(AIUsageEvent.created_at >= _today_start())) or 0
    )


def check_budget() -> None:
    """Raise GeminiBudgetExceededError if today's requests already reached the configured budget."""
    from ai.gemini.client import GeminiBudgetExceededError
    from app.core.database import SessionLocal

    try:
        with SessionLocal() as db:
            budget = configured_daily_budget(db)
            if budget is None:
                return
            used = requests_today(db)
    except GeminiBudgetExceededError:
        raise
    except Exception as exc:  # a usage-table problem must never take the assistant down
        logger.warning("Budget check skipped: %s", exc.__class__.__name__)
        return
    if used >= budget:
        raise GeminiBudgetExceededError(f"Daily AI request budget reached ({used}/{budget}).")


def record_usage(
    *,
    operation: str,
    model_name: str,
    status: str,
    input_tokens: int = 0,
    output_tokens: int = 0,
    total_tokens: Optional[int] = None,
    item_count: int = 1,
    latency_ms: float = 0.0,
) -> None:
    """Persist one request. Failures here are logged and swallowed: accounting must not break answers."""
    from app.core.database import SessionLocal
    from app.models.entities import AIUsageEvent

    try:
        with SessionLocal() as db:
            db.add(
                AIUsageEvent(
                    operation=operation,
                    model_name=model_name,
                    status=status,
                    input_tokens=int(input_tokens or 0),
                    output_tokens=int(output_tokens or 0),
                    total_tokens=int(total_tokens if total_tokens is not None else (input_tokens or 0) + (output_tokens or 0)),
                    item_count=item_count,
                    latency_ms=float(latency_ms or 0.0),
                )
            )
            db.commit()
    except Exception as exc:
        logger.warning("Could not record AI usage: %s", exc.__class__.__name__)
