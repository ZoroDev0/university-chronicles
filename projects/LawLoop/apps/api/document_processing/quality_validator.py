from __future__ import annotations

import hashlib
import re
from typing import Any, Dict, List

from document_processing.chunker import SegmentedChunk
from document_processing.clause_classifier import ClassifiedClause
from document_processing.pdf_extractor import ExtractedDocument

VALID_CATEGORIES = {
    "payment",
    "termination",
    "liability",
    "confidentiality",
    "indemnification",
    "intellectual_property",
    "dispute_resolution",
    "governing_law",
    "renewal",
    "data_protection",
}


def validate_processing_outputs(
    extracted: ExtractedDocument,
    chunks: List[SegmentedChunk],
    clauses: List[ClassifiedClause],
    embeddings_created: int,
    embedding_errors: int = 0,
) -> Dict[str, Any]:
    """Step 6 Processing Validation: verify completeness, chunk quality, metadata, and embeddings."""
    warnings: List[str] = []
    errors: List[str] = []

    # 1. Extraction completeness
    empty_pages = [p.page_number for p in extracted.pages if p.char_count < 10]
    if len(empty_pages) > max(2, int(extracted.page_count * 0.25)):
        warnings.append(
            f"{len(empty_pages)} pages contained minimal or no extractable text: {empty_pages[:10]}"
        )

    # 2. Empty chunks
    empty_chunks = [c.chunk_index for c in chunks if not c.text.strip()]
    if empty_chunks:
        errors.append(f"Detected {len(empty_chunks)} empty chunks.")

    # 3. Duplicate chunks
    seen_hashes = set()
    duplicate_indices: List[int] = []
    for c in chunks:
        norm = re.sub(r"\s+", " ", c.text.strip().lower())
        h = hashlib.sha256(norm.encode("utf-8")).hexdigest()
        if h in seen_hashes:
            duplicate_indices.append(c.chunk_index)
        else:
            seen_hashes.add(h)
    if duplicate_indices:
        warnings.append(
            f"Detected {len(duplicate_indices)} duplicate chunk text blocks (indices: {duplicate_indices[:8]})."
        )

    # 4. Missing or out-of-range page references
    bad_page_refs = [
        c.chunk_index
        for c in chunks
        if c.page_number < 1 or c.page_number > extracted.page_count
    ]
    if bad_page_refs:
        errors.append(f"Found {len(bad_page_refs)} chunks with invalid page references.")

    # 5. Invalid clause metadata
    invalid_clauses = [
        cl.clause_id
        for cl in clauses
        if cl.category not in VALID_CATEGORIES or not cl.excerpt.strip() or cl.page_number < 1
    ]
    if invalid_clauses:
        errors.append(f"Found {len(invalid_clauses)} clauses with invalid metadata.")

    # 6. Embedding generation coverage
    if embedding_errors > 0:
        warnings.append(
            f"{embedding_errors} chunk(s) failed Gemini embedding generation; lexical fallback remains active."
        )
    elif len(chunks) > 0 and embeddings_created == 0:
        warnings.append(
            "Vector embeddings not yet generated (GEMINI_API_KEY not configured or skipped); hybrid lexical retrieval is active."
        )

    return {
        "passed": len(errors) == 0,
        "page_count": extracted.page_count,
        "total_extracted_chars": extracted.total_chars,
        "empty_page_count": len(empty_pages),
        "chunk_count": len(chunks),
        "duplicate_chunk_count": len(duplicate_indices),
        "clause_count": len(clauses),
        "embeddings_created": embeddings_created,
        "embedding_errors": embedding_errors,
        "errors": errors,
        "warnings": warnings,
    }
