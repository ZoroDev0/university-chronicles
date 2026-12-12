from __future__ import annotations

import csv
import io
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import func, or_, select, true
from sqlalchemy.orm import Session, joinedload

from app.core.config import get_settings
from app.core.database import get_db, is_pgvector_enabled
from app.core.security import get_current_user
from app.models.entities import (
    AIResponse,
    AuditLog,
    Conversation,
    Document,
    EvaluationRun,
    HumanReview,
    Message,
    Question,
    User,
    ValidationResult,
)
from app.services.serializers import aware

router = APIRouter(prefix="/api", tags=["analytics"])


def _is_admin(user: User) -> bool:
    return user.role == "admin"


def _iso(dt: Optional[datetime]) -> Optional[str]:
    v = aware(dt)
    return v.isoformat() if v else None


@router.get("/analytics/overview")
def get_dashboard_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Real database metrics for the Overview page, scoped to the signed-in user (admins: workspace)."""
    admin = _is_admin(current_user)
    doc_scope = select(Document.id) if admin else select(Document.id).where(Document.owner_id == current_user.id)

    def count_docs(*conds) -> int:
        stmt = select(func.count(Document.id))
        if not admin:
            stmt = stmt.where(Document.owner_id == current_user.id)
        for c in conds:
            stmt = stmt.where(c)
        return int(db.execute(stmt).scalar() or 0)

    q_stmt = select(func.count(Question.id))
    if not admin:
        q_stmt = q_stmt.where(Question.user_id == current_user.id)
    total_questions = int(db.execute(q_stmt).scalar() or 0)

    def count_validation(statuses) -> int:
        stmt = (
            select(func.count(ValidationResult.id))
            .join(AIResponse, AIResponse.id == ValidationResult.ai_response_id)
            .join(Question, Question.id == AIResponse.question_id)
            .where(ValidationResult.validation_status.in_(statuses))
        )
        if not admin:
            stmt = stmt.where(Question.user_id == current_user.id)
        return int(db.execute(stmt).scalar() or 0)

    review_stmt = (
        select(HumanReview)
        .join(AIResponse, AIResponse.id == HumanReview.ai_response_id)
        .join(Question, Question.id == AIResponse.question_id)
        .where(HumanReview.decision == "pending")
        .options(joinedload(HumanReview.ai_response).joinedload(AIResponse.question))
        .order_by(HumanReview.created_at.desc())
    )
    if current_user.role not in ("admin", "reviewer"):
        review_stmt = review_stmt.where(Question.user_id == current_user.id)
    pending_reviews = db.execute(review_stmt).unique().scalars().all()

    usage_stmt = select(
        func.avg(AIResponse.latency_ms), func.sum(AIResponse.prompt_tokens), func.sum(AIResponse.completion_tokens)
    ).join(Question, Question.id == AIResponse.question_id)
    if not admin:
        usage_stmt = usage_stmt.where(Question.user_id == current_user.id)
    avg_latency, prompt_tokens, completion_tokens = db.execute(usage_stmt).one()

    recent_docs = db.execute(
        select(Document).where(Document.id.in_(doc_scope)).order_by(Document.created_at.desc()).limit(6)
    ).scalars().all()

    recent_convs = db.execute(
        select(Conversation)
        .where(Conversation.user_id == current_user.id, Conversation.status == "active")
        .order_by(Conversation.updated_at.desc())
        .limit(6)
    ).scalars().all()
    conv_count = int(
        db.execute(select(func.count(Conversation.id)).where(Conversation.user_id == current_user.id)).scalar() or 0
    )

    logs_stmt = select(AuditLog).order_by(AuditLog.created_at.desc()).limit(10)
    if not admin:
        logs_stmt = logs_stmt.where(AuditLog.user_id == current_user.id)
    recent_logs = db.execute(logs_stmt).scalars().all()

    decided_stmt = (
        select(HumanReview)
        .join(AIResponse, AIResponse.id == HumanReview.ai_response_id)
        .join(Question, Question.id == AIResponse.question_id)
        .where(HumanReview.decision != "pending")
        .options(joinedload(HumanReview.ai_response).joinedload(AIResponse.question))
        .order_by(HumanReview.reviewed_at.desc())
        .limit(5)
    )
    if current_user.role not in ("admin", "reviewer"):
        decided_stmt = decided_stmt.where(Question.user_id == current_user.id)
    recent_reviews = db.execute(decided_stmt).unique().scalars().all()

    failures = db.execute(
        select(Document)
        .where(Document.id.in_(doc_scope), Document.status.in_(["failed", "unsupported_scanned"]))
        .order_by(Document.updated_at.desc())
        .limit(5)
    ).scalars().all()

    settings = get_settings()
    return {
        "scope": "workspace" if admin else "personal",
        "recent_reviews": [
            {
                "id": r.id,
                "decision": r.decision,
                "question_text": r.ai_response.question.question_text,
                "reviewed_at": _iso(r.reviewed_at or r.created_at),
            }
            for r in recent_reviews
        ],
        "processing_failures": [
            {
                "id": d.id,
                "title": d.title,
                "status": d.status,
                "error": d.processing_error,
                "updated_at": _iso(d.updated_at),
            }
            for d in failures
        ],
        "counts": {
            "total_documents": count_docs(),
            "processed_documents": count_docs(Document.status == "processed"),
            "failed_documents": count_docs(Document.status.in_(["failed", "unsupported_scanned"])),
            "total_conversations": conv_count,
            "total_questions": total_questions,
            "verified_answers": count_validation(["verified"]),
            "answers_requiring_review": len(pending_reviews),
            "failed_validation_attempts": count_validation(["unsupported", "citation_mismatch"]),
        },
        "ai_usage": {
            "configured_model": settings.gemini_model,
            "embedding_model": settings.embedding_model,
            "gemini_configured": settings.gemini_configured,
            "vector_backend": "pgvector" if is_pgvector_enabled() else "python_cosine_fallback",
            "avg_latency_ms": round(float(avg_latency), 2) if avg_latency is not None else None,
            "total_prompt_tokens": int(prompt_tokens or 0),
            "total_completion_tokens": int(completion_tokens or 0),
        },
        "recent_documents": [
            {
                "id": d.id,
                "title": d.title,
                "filename": d.filename,
                "mime_type": d.mime_type,
                "status": d.status,
                "page_count": d.page_count,
                "is_synthetic": d.is_synthetic,
                "created_at": _iso(d.created_at),
            }
            for d in recent_docs
        ],
        "recent_conversations": [
            {"id": c.id, "title": c.title, "pinned": c.pinned, "updated_at": _iso(c.updated_at)} for c in recent_convs
        ],
        "pending_reviews": [
            {
                "id": r.id,
                "question_text": r.ai_response.question.question_text,
                "escalation_reason": r.escalation_reason,
                "created_at": _iso(r.created_at),
            }
            for r in pending_reviews[:5]
        ],
        "recent_activity": [
            {
                "id": l.id,
                "action": l.action,
                "entity_type": l.entity_type,
                "entity_id": l.entity_id,
                "status": l.status,
                "details": l.details,
                "created_at": _iso(l.created_at),
            }
            for l in recent_logs
        ],
    }


def _filtered_responses(
    db: Session,
    current_user: User,
    *,
    document_id: Optional[str],
    date_from: Optional[datetime],
    date_to: Optional[datetime],
    user_id: Optional[str],
    prompt_version: Optional[str],
    model_name: Optional[str],
    validation_status: Optional[str],
):
    stmt = (
        select(AIResponse)
        .join(Question, AIResponse.question_id == Question.id)
        .options(joinedload(AIResponse.validation), joinedload(AIResponse.question).joinedload(Question.document))
    )
    if not _is_admin(current_user):
        stmt = stmt.where(Question.user_id == current_user.id)
    elif user_id:
        stmt = stmt.where(Question.user_id == user_id)
    if document_id:
        stmt = stmt.where(Question.document_id == document_id)
    if date_from:
        stmt = stmt.where(AIResponse.created_at >= date_from)
    if date_to:
        stmt = stmt.where(AIResponse.created_at <= date_to)
    if prompt_version:
        stmt = stmt.where(AIResponse.prompt_version_id == prompt_version)
    if model_name:
        stmt = stmt.where(AIResponse.model_name == model_name)
    responses = db.execute(stmt.order_by(AIResponse.created_at.desc())).unique().scalars().all()
    if validation_status:
        responses = [r for r in responses if r.validation and r.validation.validation_status == validation_status]
    return responses


@router.get("/analytics/metrics")
def get_filtered_analytics(
    document_id: Optional[str] = Query(default=None),
    date_from: Optional[datetime] = Query(default=None),
    date_to: Optional[datetime] = Query(default=None),
    user_id: Optional[str] = Query(default=None),
    prompt_version: Optional[str] = Query(default=None),
    model_name: Optional[str] = Query(default=None),
    validation_status: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    responses = _filtered_responses(
        db,
        current_user,
        document_id=document_id,
        date_from=date_from,
        date_to=date_to,
        user_id=user_id,
        prompt_version=prompt_version,
        model_name=model_name,
        validation_status=validation_status,
    )

    total = len(responses)
    status_breakdown: dict[str, int] = {}
    daily: dict[str, dict[str, int]] = defaultdict(lambda: {"questions": 0, "verified": 0, "review": 0})
    for r in responses:
        vs = r.validation.validation_status if r.validation else "unknown"
        status_breakdown[vs] = status_breakdown.get(vs, 0) + 1
        day = (aware(r.created_at) or datetime.now(timezone.utc)).date().isoformat()
        daily[day]["questions"] += 1
        daily[day]["verified"] += 1 if vs == "verified" else 0
        daily[day]["review"] += 1 if r.requires_human_review else 0

    verified = status_breakdown.get("verified", 0)
    unsupported = status_breakdown.get("unsupported", 0) + status_breakdown.get("citation_mismatch", 0)
    review_needed = sum(1 for r in responses if r.requires_human_review)
    avg_latency = round(sum(r.latency_ms for r in responses) / total, 2) if total else None

    fail_stmt = select(func.count(Document.id)).where(Document.status.in_(["failed", "unsupported_scanned"]))
    if not _is_admin(current_user):
        fail_stmt = fail_stmt.where(Document.owner_id == current_user.id)
    doc_failures = db.execute(fail_stmt).scalar() or 0

    eval_runs = db.execute(select(EvaluationRun)).scalars().all()
    eval_n = len(eval_runs)

    return {
        "total_questions": total,
        "successful_answers": verified,
        "unsupported_answers": unsupported,
        "verified_evidence_percentage": round(verified / total, 4) if total else None,
        "human_review_rate": round(review_needed / total, 4) if total else None,
        "avg_response_time_ms": avg_latency,
        "document_processing_failures": int(doc_failures),
        "status_breakdown": status_breakdown,
        "daily": [{"date": d, **v} for d, v in sorted(daily.items())],
        "models": sorted({r.model_name for r in responses}),
        "evaluation": {
            "total_recorded_runs": eval_n,
            "accuracy": round(sum(1 for e in eval_runs if e.answer_correct) / eval_n, 4) if eval_n else None,
            "hallucination_rate": round(sum(1 for e in eval_runs if e.hallucination_detected) / eval_n, 4) if eval_n else None,
            "validation_pass_rate": round(sum(1 for e in eval_runs if e.validation_passed) / eval_n, 4) if eval_n else None,
        },
    }


@router.get("/analytics/export")
def export_analytics_csv(
    document_id: Optional[str] = Query(default=None),
    date_from: Optional[datetime] = Query(default=None),
    date_to: Optional[datetime] = Query(default=None),
    validation_status: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    responses = _filtered_responses(
        db,
        current_user,
        document_id=document_id,
        date_from=date_from,
        date_to=date_to,
        user_id=None,
        prompt_version=None,
        model_name=None,
        validation_status=validation_status,
    )
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        ["created_at", "document", "question", "answer_status", "validation_status", "requires_review", "model", "latency_ms"]
    )
    for r in responses:
        writer.writerow(
            [
                _iso(r.created_at),
                r.question.document.title if r.question.document else "",
                r.question.question_text,
                r.status,
                r.validation.validation_status if r.validation else "",
                r.requires_human_review,
                r.model_name,
                r.latency_ms,
            ]
        )
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="lawloop-analytics.csv"'},
    )


@router.get("/audit-logs")
def list_audit_logs(
    action: Optional[str] = Query(default=None),
    document_id: Optional[str] = Query(default=None),
    entity_type: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    q: Optional[str] = Query(default=None, max_length=200),
    date_from: Optional[datetime] = Query(default=None),
    date_to: Optional[datetime] = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Audit trail. Non-admin users only ever see their own events."""
    stmt = select(AuditLog, User).outerjoin(User, User.id == AuditLog.user_id)
    if not _is_admin(current_user):
        stmt = stmt.where(AuditLog.user_id == current_user.id)
    if action:
        stmt = stmt.where(AuditLog.action == action)
    if document_id:
        stmt = stmt.where(AuditLog.document_id == document_id)
    if entity_type:
        stmt = stmt.where(AuditLog.entity_type == entity_type)
    if status_filter:
        stmt = stmt.where(AuditLog.status == status_filter)
    if date_from:
        stmt = stmt.where(AuditLog.created_at >= date_from)
    if date_to:
        # A bare date means "through the end of that day".
        end = date_to + timedelta(days=1) if date_to.time() == datetime.min.time() else date_to
        stmt = stmt.where(AuditLog.created_at <= end)
    if q and q.strip():
        like = f"%{q.strip()}%"
        stmt = stmt.where(or_(AuditLog.action.ilike(like), AuditLog.entity_type.ilike(like), AuditLog.entity_id.ilike(like)))

    rows = db.execute(stmt.order_by(AuditLog.created_at.desc()).limit(limit)).all()
    actions = db.execute(
        select(AuditLog.action).distinct().where(true() if _is_admin(current_user) else AuditLog.user_id == current_user.id)
    ).scalars().all()
    return {
        "items": [
            {
                "id": l.id,
                "user_id": l.user_id,
                "user_name": (u.display_name or u.full_name) if u else None,
                "user_email": u.email if u and _is_admin(current_user) else None,
                "document_id": l.document_id,
                "action": l.action,
                "entity_type": l.entity_type,
                "entity_id": l.entity_id,
                "status": l.status,
                "details": l.details,
                "created_at": _iso(l.created_at),
            }
            for l, u in rows
        ],
        "actions": sorted(actions),
    }


@router.get("/analytics/conversations")
def conversation_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Feedback totals on the user's own assistant answers."""
    rows = db.execute(
        select(Message.feedback, func.count(Message.id))
        .join(Conversation, Conversation.id == Message.conversation_id)
        .where(Conversation.user_id == current_user.id, Message.role == "assistant")
        .group_by(Message.feedback)
    ).all()
    counts = {str(k): int(v) for k, v in rows}
    return {"up": counts.get("up", 0), "down": counts.get("down", 0), "none": counts.get("None", 0)}
