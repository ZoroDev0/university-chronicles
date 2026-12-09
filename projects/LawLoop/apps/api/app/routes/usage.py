"""Observed Gemini usage for the Overview graph, and the administrator's demonstration budget.

Three things are reported separately and never blended:

1. **Observed usage**: requests and tokens LawLoop actually sent, from ``ai_usage_events``
   (token counts are Google's own ``usage_metadata``).
2. **Application budget**: an optional daily request cap set by an administrator. LawLoop
   enforces it; it is *not* Google's quota.
3. **Provider quota / rate limits**: not available through the Gemini API, so the response
   says so and links to Google AI Studio instead of estimating anything.
"""
from __future__ import annotations

from collections import defaultdict
from datetime import datetime, time, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ai.gemini.usage import BUDGET_KEY, configured_daily_budget, requests_today
from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.entities import AIUsageEvent, AppSetting, User
from app.services.audit_service import record_audit_event
from app.services.serializers import aware

router = APIRouter(prefix="/api/usage", tags=["usage"])

AI_STUDIO_USAGE_URL = "https://aistudio.google.com/usage"
AI_STUDIO_RATE_LIMITS_URL = "https://aistudio.google.com/rate-limit"
GEMINI_RATE_LIMIT_DOCS_URL = "https://ai.google.dev/gemini-api/docs/rate-limits"


class BudgetUpdate(BaseModel):
    # None or 0 removes the cap.
    daily_requests: Optional[int] = Field(default=None, ge=0, le=100_000)


def _budget_block(db: Session) -> dict:
    row = db.get(AppSetting, BUDGET_KEY)
    budget = configured_daily_budget(db)
    used = requests_today(db)
    source = None
    if budget is not None:
        source = "administrator" if row is not None and row.value.get("daily_requests") else "environment"
    return {
        "daily_requests": budget,
        "source": source,
        "used_today": used,
        "remaining_today": max(0, budget - used) if budget is not None else None,
        "note": "A LawLoop limit set for this workspace. It is not your Google account quota.",
    }


@router.get("/summary")
def usage_summary(
    days: int = Query(default=30, ge=1, le=90),
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
) -> dict:
    settings = get_settings()
    today = datetime.now(timezone.utc).date()
    start_day = today - timedelta(days=days - 1)
    start = datetime.combine(start_day, time.min, tzinfo=timezone.utc)

    rows = db.execute(select(AIUsageEvent).where(AIUsageEvent.created_at >= start)).scalars().all()

    blank = lambda: {"requests": 0, "failed": 0, "rate_limited": 0, "input_tokens": 0, "output_tokens": 0, "total_tokens": 0}
    per_day: dict = defaultdict(blank)
    by_model: dict = defaultdict(lambda: {"requests": 0, "total_tokens": 0})
    by_operation: dict = defaultdict(int)
    for r in rows:
        day = aware(r.created_at).date().isoformat()
        d = per_day[day]
        d["requests"] += 1
        if r.status == "rate_limited":
            d["rate_limited"] += 1
        elif r.status != "ok":
            d["failed"] += 1
        d["input_tokens"] += r.input_tokens
        d["output_tokens"] += r.output_tokens
        d["total_tokens"] += r.total_tokens
        by_model[r.model_name]["requests"] += 1
        by_model[r.model_name]["total_tokens"] += r.total_tokens
        by_operation[r.operation] += 1

    series = []
    for i in range(days):
        day = (start_day + timedelta(days=i)).isoformat()
        series.append({"date": day, **per_day.get(day, blank())})

    totals = blank()
    for d in series:
        for k in totals:
            totals[k] += d[k]

    all_time = db.execute(select(func.count(AIUsageEvent.id), func.min(AIUsageEvent.created_at))).one()

    return {
        "range_days": days,
        "series": series,
        "totals": totals,
        "today": series[-1],
        "by_model": [{"model": m, **v} for m, v in sorted(by_model.items(), key=lambda kv: -kv[1]["requests"])],
        "by_operation": dict(by_operation),
        "recorded_since": aware(all_time[1]).isoformat() if all_time[1] else None,
        "all_time_requests": int(all_time[0] or 0),
        "budget": _budget_block(db),
        "provider_quota": {
            "available": False,
            "note": (
                "Google does not expose remaining quota through the Gemini API, so LawLoop cannot show it. "
                "Check usage and rate limits for your key in Google AI Studio."
            ),
            "usage_url": AI_STUDIO_USAGE_URL,
            "rate_limits_url": AI_STUDIO_RATE_LIMITS_URL,
            "docs_url": GEMINI_RATE_LIMIT_DOCS_URL,
        },
        "config": {
            "model": settings.gemini_model,
            "embedding_model": settings.embedding_model,
            "gemini_key_present": settings.gemini_key_present,
            "ai_calls_enabled": settings.ai_calls_enabled,
        },
    }


@router.put("/budget")
def set_budget(
    payload: BudgetUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles("admin")),
) -> dict:
    row = db.get(AppSetting, BUDGET_KEY)
    value = {"daily_requests": payload.daily_requests or None}
    if row is None:
        db.add(AppSetting(key=BUDGET_KEY, value=value))
    else:
        row.value = value
    record_audit_event(
        db,
        action="ai_budget_updated",
        entity_type="app_setting",
        entity_id=BUDGET_KEY,
        user_id=admin.id,
        details=value,
    )
    db.commit()
    return _budget_block(db)
