from __future__ import annotations

import logging
import math
import re
from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple

import numpy as np
from sqlalchemy import bindparam, select, text
from sqlalchemy.orm import Session

from app.core.database import is_pgvector_enabled
from app.models.entities import Clause, DocumentChunk, Embedding

logger = logging.getLogger("lawloop.rag")

STOPWORDS = {
    "the", "a", "an", "and", "or", "but", "if", "then", "else", "for", "of", "to", "in",
    "on", "at", "by", "from", "with", "about", "as", "into", "like", "through", "after",
    "over", "between", "out", "against", "during", "without", "before", "under", "around",
    "among", "is", "are", "was", "were", "be", "been", "being", "have", "has", "had",
    "do", "does", "did", "what", "which", "who", "whom", "this", "that", "these", "those",
    "can", "will", "shall", "may", "must", "should", "would", "could", "it", "its", "any",
    "does", "contract", "agreement", "document", "say", "state", "specify",
}

CLAUSE_REF_RE = re.compile(r"\b(?:section|clause|article)?\s*(\d+(?:\.\d+){1,2})\b", re.IGNORECASE)
SCHEDULE_REF_RE = re.compile(r"\b(schedule\s+[a-z])\b", re.IGNORECASE)


@dataclass
class RetrievedPassage:
    chunk_id: str
    document_id: str
    chunk_index: int
    clause_id: Optional[str]
    section_heading: Optional[str]
    page_number: int
    page_end: int
    text: str
    vector_score: float
    lexical_score: float
    combined_score: float
    retrieval_backend: str


def _tokenize(text_value: str) -> List[str]:
    tokens = re.findall(r"[a-z0-9]+(?:[\.\-][a-z0-9]+)*", text_value.lower())
    return [t for t in tokens if len(t) > 1 and t not in STOPWORDS]


def _cosine_similarity(a: List[float], b: List[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    va = np.asarray(a, dtype=np.float32)
    vb = np.asarray(b, dtype=np.float32)
    denom = float(np.linalg.norm(va) * np.linalg.norm(vb))
    if denom == 0.0:
        return 0.0
    return float(np.dot(va, vb) / denom)


def sync_pgvector_row(db: Session, embedding_id: str, vector: List[float]) -> None:
    """Populate the native PostgreSQL pgvector column when the extension is enabled."""
    if not is_pgvector_enabled():
        return
    vec_literal = "[" + ",".join(f"{float(x):.6f}" for x in vector) + "]"
    try:
        db.execute(
            text(
                "UPDATE embeddings SET embedding_vector = CAST(:vec AS vector) WHERE id = :eid"
            ),
            {"vec": vec_literal, "eid": embedding_id},
        )
    except Exception as exc:
        logger.warning("Could not update pgvector column for embedding %s: %s", embedding_id, exc)


def retrieve_relevant_passages(
    db: Session,
    *,
    query: str,
    document_id: Optional[str] = None,
    document_ids: Optional[List[str]] = None,
    query_embedding: Optional[List[float]] = None,
    top_k: int = 6,
    clause_category: Optional[str] = None,
) -> List[RetrievedPassage]:
    """Hybrid semantic (pgvector / cosine fallback) + lexical BM25-style retrieval with metadata filtering.

    Retrieval is strictly limited to the explicit document scope passed in. The
    caller (conversation workflow) is responsible for deciding that scope and
    for having verified the user may read every document in it.
    """
    scope: List[str] = list(dict.fromkeys([*(document_ids or []), *([document_id] if document_id else [])]))
    if not scope:
        return []
    chunk_stmt = select(DocumentChunk).where(DocumentChunk.document_id.in_(scope))

    if clause_category:
        matching_chunk_ids = [
            row[0]
            for row in db.execute(
                select(Clause.chunk_id).where(
                    Clause.document_id.in_(scope),
                    Clause.category == clause_category,
                )
            ).all()
        ]
        if matching_chunk_ids:
            chunk_stmt = chunk_stmt.where(DocumentChunk.id.in_(matching_chunk_ids))

    chunks = db.execute(chunk_stmt.order_by(DocumentChunk.chunk_index)).scalars().all()
    if not chunks:
        return []

    # 1. Vector similarity scores (pgvector SQL when available, else Python exact cosine)
    vector_scores: Dict[str, float] = {}
    retrieval_backend = "lexical_only"

    if query_embedding:
        if is_pgvector_enabled():
            try:
                vec_literal = "[" + ",".join(f"{float(x):.6f}" for x in query_embedding) + "]"
                rows = db.execute(
                    text(
                        """
                        SELECT chunk_id, 1 - (embedding_vector <=> CAST(:qvec AS vector)) AS sim
                        FROM embeddings
                        WHERE document_id IN :doc_ids AND embedding_vector IS NOT NULL
                        ORDER BY embedding_vector <=> CAST(:qvec AS vector)
                        LIMIT :lim
                        """
                    ).bindparams(bindparam("doc_ids", expanding=True)),
                    {"qvec": vec_literal, "doc_ids": scope, "lim": max(top_k * 4, 24) * len(scope)},
                ).all()
                for cid, sim in rows:
                    vector_scores[str(cid)] = max(0.0, float(sim))
                if vector_scores:
                    retrieval_backend = "pgvector_hybrid"
            except Exception as exc:
                logger.warning("pgvector query failed (%s); falling back to Python cosine.", exc)

        if not vector_scores:
            embeddings = db.execute(
                select(Embedding).where(Embedding.document_id.in_(scope))
            ).scalars().all()
            for emb in embeddings:
                sim = _cosine_similarity(query_embedding, emb.embedding_json)
                vector_scores[emb.chunk_id] = max(0.0, sim)
            if vector_scores:
                retrieval_backend = "python_cosine_hybrid"

    # 2. Lexical BM25-inspired scoring + explicit clause/schedule ID boosting
    query_tokens = _tokenize(query)
    query_token_set = set(query_tokens)
    explicit_clauses = {m.group(1).lower() for m in CLAUSE_REF_RE.finditer(query)}
    explicit_schedules = {m.group(1).lower() for m in SCHEDULE_REF_RE.finditer(query)}

    # Document frequency across chunks for IDF weighting
    doc_freq: Dict[str, int] = {}
    chunk_tokens_map: Dict[str, List[str]] = {}
    for ch in chunks:
        toks = _tokenize(f"{ch.clause_id or ''} {ch.section_heading or ''} {ch.text}")
        chunk_tokens_map[ch.id] = toks
        for tok in set(toks):
            doc_freq[tok] = doc_freq.get(tok, 0) + 1

    total_chunks = max(len(chunks), 1)
    avg_len = sum(len(v) for v in chunk_tokens_map.values()) / total_chunks or 1.0

    scored: List[Tuple[float, RetrievedPassage]] = []
    raw_lex_scores: Dict[str, float] = {}

    for ch in chunks:
        toks = chunk_tokens_map[ch.id]
        tf_counts: Dict[str, int] = {}
        for t in toks:
            tf_counts[t] = tf_counts.get(t, 0) + 1

        bm25 = 0.0
        k1 = 1.4
        b = 0.75
        doc_len = len(toks) or 1
        for qt in query_token_set:
            tf = tf_counts.get(qt, 0)
            if tf == 0:
                continue
            df = doc_freq.get(qt, 1)
            idf = math.log(1.0 + (total_chunks - df + 0.5) / (df + 0.5))
            bm25 += idf * ((tf * (k1 + 1.0)) / (tf + k1 * (1.0 - b + b * (doc_len / avg_len))))

        # Explicit legal reference boost (e.g. user asks about "Section 4.2" or "Schedule C")
        clause_id_l = (ch.clause_id or "").lower()
        heading_l = (ch.section_heading or "").lower()
        if explicit_clauses and any(ec == clause_id_l or ec in clause_id_l for ec in explicit_clauses):
            bm25 += 6.0
        if explicit_schedules and any(es in heading_l or es in clause_id_l for es in explicit_schedules):
            bm25 += 3.5

        raw_lex_scores[ch.id] = bm25

    max_lex = max(raw_lex_scores.values()) if raw_lex_scores else 1.0
    max_lex = max(max_lex, 1e-6)

    for ch in chunks:
        v_score = vector_scores.get(ch.id, 0.0)
        l_norm = min(1.0, raw_lex_scores[ch.id] / max_lex) if raw_lex_scores[ch.id] > 0 else 0.0

        if vector_scores:
            combined = 0.65 * v_score + 0.35 * l_norm
        else:
            combined = l_norm

        scored.append(
            (
                combined,
                RetrievedPassage(
                    chunk_id=ch.id,
                    document_id=ch.document_id,
                    chunk_index=ch.chunk_index,
                    clause_id=ch.clause_id,
                    section_heading=ch.section_heading,
                    page_number=ch.page_number,
                    page_end=ch.page_end,
                    text=ch.text,
                    vector_score=round(v_score, 4),
                    lexical_score=round(l_norm, 4),
                    combined_score=round(combined, 4),
                    retrieval_backend=retrieval_backend,
                ),
            )
        )

    scored.sort(key=lambda item: item[0], reverse=True)
    return [p for _, p in scored[:top_k]]
