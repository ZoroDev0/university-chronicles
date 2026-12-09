from __future__ import annotations

from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.entities import Clause, Document, User
from app.schemas.domain import ClauseResponse

router = APIRouter(prefix="/api/clauses", tags=["clauses"])


@router.get("", response_model=List[ClauseResponse])
def list_clauses(
    document_id: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    min_confidence: float = Query(default=0.0, ge=0.0, le=1.0),
    q: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[ClauseResponse]:
    stmt = select(Clause).join(Document, Clause.document_id == Document.id)
    if current_user.role not in ("admin", "reviewer"):
        stmt = stmt.where((Document.owner_id == current_user.id) | (Document.is_synthetic.is_(True)))
    if document_id:
        stmt = stmt.where(Clause.document_id == document_id)
    if category:
        stmt = stmt.where(Clause.category == category)
    if min_confidence > 0:
        stmt = stmt.where(Clause.confidence >= min_confidence)
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(
            (Clause.excerpt.ilike(like))
            | (Clause.clause_id.ilike(like))
            | (Clause.section_heading.ilike(like))
        )

    rows = db.execute(
        stmt.order_by(Clause.page_number.asc(), Clause.confidence.desc()).limit(300)
    ).scalars().all()
    return [ClauseResponse.model_validate(r) for r in rows]
