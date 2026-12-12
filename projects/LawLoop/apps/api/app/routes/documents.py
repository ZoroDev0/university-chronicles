from __future__ import annotations

import re
import uuid
from datetime import datetime
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Response, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ai.workflows.pipelines import run_document_ingestion_workflow
from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.entities import (
    Clause,
    Document,
    DocumentChunk,
    DocumentPage,
    Embedding,
    User,
)
from app.schemas.domain import (
    DocumentDetailResponse,
    DocumentPageResponse,
    DocumentRenameRequest,
    DocumentSummary,
)
from app.services.audit_service import record_audit_event
from document_processing.extractors import (
    FILE_TYPES,
    SUPPORTED_EXTENSIONS,
    UnsupportedFileError,
    detect_file_type,
)
from document_processing.pdf_extractor import compute_sha256

router = APIRouter(prefix="/api/documents", tags=["documents"])


def _safe_filename(name: str) -> str:
    base = Path(name).name
    cleaned = re.sub(r"[^A-Za-z0-9._\-]", "_", base)
    return cleaned[:160] or "document"


def _get_accessible_document(db: Session, document_id: str, user: User) -> Document:
    """Read access: owner, the shared synthetic benchmark, or reviewers/admins (for the Review Centre)."""
    doc = db.get(Document, document_id)
    if not doc or (doc.owner_id != user.id and user.role not in ("admin", "reviewer") and not doc.is_synthetic):
        # 404 rather than 403 so document ids cannot be probed.
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")
    return doc


def _get_modifiable_document(db: Session, document_id: str, user: User) -> Document:
    """Write access (rename, reprocess, delete): the owner, or an admin."""
    doc = _get_accessible_document(db, document_id, user)
    if doc.owner_id != user.id and user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the document owner can modify it.")
    return doc


@router.get("/supported-types")
def supported_types() -> dict:
    settings = get_settings()
    return {
        "extensions": SUPPORTED_EXTENSIONS,
        "types": [{"key": k, "label": v["label"], "mime": v["mime"], "extensions": sorted(v["extensions"])} for k, v in FILE_TYPES.items()],
        "max_upload_bytes": settings.max_upload_size,
        "ocr_supported": False,
    }


@router.get("", response_model=List[DocumentSummary])
def list_documents(
    q: Optional[str] = Query(default=None, max_length=200),
    content: bool = Query(default=False, description="Also search inside extracted document text"),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    file_type: Optional[str] = Query(default=None, alias="type"),
    date_from: Optional[datetime] = Query(default=None),
    date_to: Optional[datetime] = Query(default=None),
    scope: str = Query(default="mine", pattern="^(mine|all)$"),
    sort: str = Query(default="recent", pattern="^(recent|oldest|title|size)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[DocumentSummary]:
    """The user's Library. scope=all additionally shows other users' documents to reviewers/admins."""
    stmt = select(Document)
    if scope == "all" and current_user.role in ("admin", "reviewer"):
        pass
    else:
        stmt = stmt.where((Document.owner_id == current_user.id) | (Document.is_synthetic.is_(True)))
    if status_filter:
        statuses = [s.strip() for s in status_filter.split(",") if s.strip()]
        stmt = stmt.where(Document.status.in_(statuses))
    if file_type and file_type in FILE_TYPES:
        stmt = stmt.where(Document.mime_type == FILE_TYPES[file_type]["mime"])
    if date_from:
        stmt = stmt.where(Document.created_at >= date_from)
    if date_to:
        stmt = stmt.where(Document.created_at <= date_to)
    if q and q.strip():
        like = f"%{q.strip()}%"
        cond = (Document.title.ilike(like)) | (Document.filename.ilike(like))
        if content:
            in_text = select(DocumentPage.document_id).where(DocumentPage.extracted_text.ilike(like))
            cond = cond | Document.id.in_(in_text)
        stmt = stmt.where(cond)

    order = {
        "recent": Document.created_at.desc(),
        "oldest": Document.created_at.asc(),
        "title": Document.title.asc(),
        "size": Document.file_size_bytes.desc(),
    }[sort]
    docs = db.execute(stmt.order_by(order)).scalars().all()
    return [DocumentSummary.model_validate(d) for d in docs]


@router.post("/upload", response_model=DocumentDetailResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(
    response: Response,
    file: UploadFile = File(...),
    title: Optional[str] = Form(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DocumentDetailResponse:
    """Upload a PDF, DOCX, TXT, Markdown or CSV file into the user's Library and process it.

    The type is determined from the extension and verified against the file's bytes;
    the browser's Content-Type header is ignored. Re-uploading identical bytes returns
    the existing document (is_duplicate=true) instead of storing a second copy.
    """
    settings = get_settings()
    raw_bytes = await file.read(settings.max_upload_size + 1)
    if len(raw_bytes) > settings.max_upload_size:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds the {settings.max_upload_size // (1024 * 1024)} MB upload limit.",
        )
    original_name = file.filename or "document"
    try:
        file_type = detect_file_type(original_name, raw_bytes)
    except UnsupportedFileError as exc:
        raise HTTPException(status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, detail=str(exc)) from exc

    sha = compute_sha256(raw_bytes)
    duplicate = db.execute(
        select(Document).where(Document.owner_id == current_user.id, Document.sha256_hash == sha)
    ).scalars().first()
    if duplicate:
        response.status_code = status.HTTP_200_OK
        detail = _build_detail_response(db, duplicate)
        detail.is_duplicate = True
        return detail

    doc_id = str(uuid.uuid4())
    safe_name = _safe_filename(original_name)
    stored_path = settings.storage_dir / f"{doc_id}_{safe_name}"
    stored_path.write_bytes(raw_bytes)

    doc_title = (title or Path(safe_name).stem.replace("_", " ").replace("-", " ")).strip()[:255]
    doc = Document(
        id=doc_id,
        owner_id=current_user.id,
        title=doc_title or safe_name,
        filename=safe_name,
        storage_path=str(stored_path),
        mime_type=FILE_TYPES[file_type]["mime"],
        file_size_bytes=len(raw_bytes),
        sha256_hash=sha,
        status="uploaded",
    )
    db.add(doc)
    db.flush()  # the audit row references the document; insert the document first
    record_audit_event(
        db,
        action="document_uploaded",
        entity_type="document",
        entity_id=doc.id,
        user_id=current_user.id,
        document_id=doc.id,
        details={"filename": safe_name, "size_bytes": len(raw_bytes), "type": file_type},
    )
    db.commit()
    db.refresh(doc)

    # Controlled 6-stage ingestion workflow (extraction -> chunking -> clauses -> embeddings -> validation)
    doc = run_document_ingestion_workflow(db, document=doc, user_id=current_user.id)
    return _build_detail_response(db, doc)


@router.get("/{document_id}", response_model=DocumentDetailResponse)
def get_document(
    document_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DocumentDetailResponse:
    doc = _get_accessible_document(db, document_id, current_user)
    return _build_detail_response(db, doc)


@router.get("/{document_id}/pages", response_model=List[DocumentPageResponse])
def get_document_pages(
    document_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[DocumentPageResponse]:
    doc = _get_accessible_document(db, document_id, current_user)
    pages = db.execute(
        select(DocumentPage)
        .where(DocumentPage.document_id == doc.id)
        .order_by(DocumentPage.page_number)
    ).scalars().all()
    return [DocumentPageResponse.model_validate(p) for p in pages]


@router.get("/{document_id}/file")
def download_document_file(
    document_id: str,
    download: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Stream the original uploaded file (the source of truth for the PDF viewer).

    Access is checked per request (owner, reviewers/admins, or the shared synthetic benchmark).
    Byte-range requests are honoured, so PDF.js can load large files incrementally.
    ``?download=1`` asks the browser to save the file instead of displaying it.
    """
    doc = _get_accessible_document(db, document_id, current_user)
    path = Path(doc.storage_path)
    if not path.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="The original file is missing from persistent storage.",
        )
    return FileResponse(
        path=str(path),
        media_type=doc.mime_type,
        filename=doc.filename,
        content_disposition_type="attachment" if download else "inline",
        headers={"Cache-Control": "private, max-age=300", "X-Content-Type-Options": "nosniff"},
    )


@router.patch("/{document_id}", response_model=DocumentDetailResponse)
def rename_document(
    document_id: str,
    payload: DocumentRenameRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DocumentDetailResponse:
    doc = _get_modifiable_document(db, document_id, current_user)
    old = doc.title
    doc.title = payload.title.strip()[:255]
    record_audit_event(
        db,
        action="document_renamed",
        entity_type="document",
        entity_id=doc.id,
        user_id=current_user.id,
        document_id=doc.id,
        details={"from": old, "to": doc.title},
    )
    db.commit()
    db.refresh(doc)
    return _build_detail_response(db, doc)


@router.get("/{document_id}/search")
def search_within_document(
    document_id: str,
    q: str = Query(min_length=2, max_length=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = _get_accessible_document(db, document_id, current_user)
    needle = q.strip().lower()
    pages = db.execute(
        select(DocumentPage)
        .where(DocumentPage.document_id == doc.id)
        .order_by(DocumentPage.page_number)
    ).scalars().all()

    matches = []
    for p in pages:
        lower = p.extracted_text.lower()
        idx = lower.find(needle)
        if idx != -1:
            start = max(0, idx - 90)
            end = min(len(p.extracted_text), idx + len(needle) + 130)
            matches.append(
                {
                    "page_number": p.page_number,
                    "snippet": p.extracted_text[start:end].strip(),
                    "offset": idx,
                    "match_count": lower.count(needle),
                }
            )
    return {"document_id": doc.id, "query": q, "total_matching_pages": len(matches), "matches": matches}


@router.post("/{document_id}/reprocess", response_model=DocumentDetailResponse)
def reprocess_document(
    document_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DocumentDetailResponse:
    doc = _get_modifiable_document(db, document_id, current_user)
    doc = run_document_ingestion_workflow(db, document=doc, user_id=current_user.id)
    return _build_detail_response(db, doc)


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT, response_class=Response)
def delete_document(
    document_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = _get_modifiable_document(db, document_id, current_user)
    if doc.is_synthetic and current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="The shared benchmark document can only be removed by an admin.")
    storage_file = Path(doc.storage_path)
    filename = doc.filename
    db.delete(doc)
    record_audit_event(
        db,
        action="document_deleted",
        entity_type="document",
        entity_id=document_id,
        user_id=current_user.id,
        details={"filename": filename},
    )
    db.commit()
    if storage_file.exists():
        try:
            storage_file.unlink()
        except OSError:
            pass


def _build_detail_response(db: Session, doc: Document) -> DocumentDetailResponse:
    chunk_count = db.execute(
        select(func.count(DocumentChunk.id)).where(DocumentChunk.document_id == doc.id)
    ).scalar() or 0
    clause_count = db.execute(
        select(func.count(Clause.id)).where(Clause.document_id == doc.id)
    ).scalar() or 0
    embedding_count = db.execute(
        select(func.count(Embedding.id)).where(Embedding.document_id == doc.id)
    ).scalar() or 0

    data = DocumentSummary.model_validate(doc).model_dump()
    return DocumentDetailResponse(
        **data,
        doc_metadata=doc.doc_metadata or {},
        processing_history=doc.processing_history or [],
        chunk_count=int(chunk_count),
        clause_count=int(clause_count),
        embedding_count=int(embedding_count),
    )
