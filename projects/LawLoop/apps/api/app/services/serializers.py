from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional

from app.models.entities import AIResponse
from app.schemas.domain import EvidenceCitationOut, QAResponseOut, ValidationResultOut


def aware(dt: Optional[datetime]) -> Optional[datetime]:
    """SQLite drops tzinfo; all timestamps are stored in UTC, so re-attach it before serialising."""
    if dt is None:
        return None
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def serialize_qa(ai_resp: AIResponse) -> QAResponseOut:
    q = ai_resp.question
    latest_review = ai_resp.reviews[-1] if ai_resp.reviews else None
    return QAResponseOut(
        question_id=q.id,
        ai_response_id=ai_resp.id,
        document_id=q.document_id,
        question_text=q.question_text,
        answer=ai_resp.answer_text,
        status=ai_resp.status,
        model_confidence=ai_resp.model_confidence,
        reasoning_summary=ai_resp.reasoning_summary,
        requires_human_review=ai_resp.requires_human_review,
        model_name=ai_resp.model_name,
        prompt_version_id=ai_resp.prompt_version_id,
        latency_ms=ai_resp.latency_ms,
        injection_detected=ai_resp.injection_detected,
        citations=[EvidenceCitationOut.model_validate(c) for c in ai_resp.citations],
        validation=ValidationResultOut.model_validate(ai_resp.validation) if ai_resp.validation else None,
        retrieved_chunks=ai_resp.retrieved_chunks or [],
        review_id=latest_review.id if latest_review else None,
        created_at=aware(ai_resp.created_at),
    )
