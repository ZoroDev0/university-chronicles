from __future__ import annotations

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.entities import PromptTemplate, PromptVersion, User
from app.schemas.domain import CreatePromptVersionRequest, PromptTemplateOut, PromptVersionOut
from app.services.audit_service import record_audit_event

router = APIRouter(prefix="/api/prompts", tags=["prompts"])


@router.get("", response_model=List[PromptTemplateOut])
def list_prompts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[PromptTemplateOut]:
    templates = db.execute(
        select(PromptTemplate)
        .options(joinedload(PromptTemplate.versions))
        .order_by(PromptTemplate.code.asc())
    ).unique().scalars().all()
    return [PromptTemplateOut.model_validate(t) for t in templates]


@router.post("/{code}/versions", response_model=PromptVersionOut, status_code=status.HTTP_201_CREATED)
def create_prompt_version(
    code: str,
    payload: CreatePromptVersionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
) -> PromptVersionOut:
    tpl = db.execute(
        select(PromptTemplate).where(PromptTemplate.code == code.upper())
    ).scalar_one_or_none()
    if not tpl:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prompt template not found.")

    dup = db.execute(
        select(PromptVersion).where(
            PromptVersion.template_id == tpl.id,
            PromptVersion.version == payload.version.strip(),
        )
    ).scalar_one_or_none()
    if dup:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Version '{payload.version}' already exists for {tpl.code}. Existing versions are immutable to preserve evaluation reproducibility.",
        )

    ver = PromptVersion(
        template_id=tpl.id,
        version=payload.version.strip(),
        role=payload.role,
        context=payload.context,
        task=payload.task,
        constraints=payload.constraints,
        examples=payload.examples,
        output_format=payload.output_format,
        is_locked=True,
        change_notes=payload.change_notes,
        created_by=current_user.id,
    )
    db.add(ver)
    db.flush()

    if payload.activate:
        tpl.active_version = ver.version

    record_audit_event(
        db,
        action="prompt_version_created",
        entity_type="prompt_version",
        entity_id=ver.id,
        user_id=current_user.id,
        details={"code": tpl.code, "version": ver.version, "activated": payload.activate},
    )
    db.commit()
    db.refresh(ver)
    return PromptVersionOut.model_validate(ver)


@router.post("/{code}/activate/{version}", response_model=PromptTemplateOut)
def activate_prompt_version(
    code: str,
    version: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
) -> PromptTemplateOut:
    """Switch the active version. Versions themselves are immutable; this only moves the pointer."""
    tpl = db.execute(
        select(PromptTemplate).where(PromptTemplate.code == code.upper()).options(joinedload(PromptTemplate.versions))
    ).unique().scalar_one_or_none()
    if not tpl:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prompt template not found.")
    if version not in {v.version for v in tpl.versions}:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Version '{version}' does not exist for {tpl.code}.")
    previous = tpl.active_version
    tpl.active_version = version
    record_audit_event(
        db,
        action="prompt_version_activated",
        entity_type="prompt_template",
        entity_id=tpl.id,
        user_id=current_user.id,
        details={"code": tpl.code, "from": previous, "to": version},
    )
    db.commit()
    db.refresh(tpl)
    return PromptTemplateOut.model_validate(tpl)
