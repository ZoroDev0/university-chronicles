from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional

from document_processing.pdf_extractor import ExtractedPage

# Recognizes numbered clauses like "4.2", "12.3.1", "Section 4.2", "Schedule C §3.4"
CLAUSE_START_RE = re.compile(
    r"^(?:(?:Section|Clause)\s+)?(?P<clause_id>\d+(?:\.\d+){1,3})\.?\s+(?P<rest>.+)$",
    re.IGNORECASE,
)
ARTICLE_HEADING_RE = re.compile(
    r"^(?:ARTICLE\s+[IVXLC0-9]+|SCHEDULE\s+[A-Z0-9]+|EXHIBIT\s+[A-Z0-9]+)\b.*$",
    re.IGNORECASE,
)
SCHEDULE_CLAUSE_RE = re.compile(
    r"^(?P<sched>Schedule\s+[A-Z])\s*[§\-:]\s*(?P<num>\d+(?:\.\d+)*)\.?\s+(?P<rest>.+)$",
    re.IGNORECASE,
)
SENTENCE_SPLIT_RE = re.compile(r"(?<=[.!?])\s+(?=[A-Z0-9(\"'])")


@dataclass
class SegmentedChunk:
    chunk_index: int
    clause_id: Optional[str]
    section_heading: Optional[str]
    page_number: int
    page_end: int
    text: str
    token_estimate: int
    source_location: Dict[str, Any] = field(default_factory=dict)


def _estimate_tokens(text: str) -> int:
    return max(1, int(len(text.split()) * 1.3))


def _split_long_block_at_sentences(text: str, max_chars: int) -> List[str]:
    if len(text) <= max_chars:
        return [text]

    sentences = SENTENCE_SPLIT_RE.split(text)
    if len(sentences) <= 1:
        # Fallback to word boundary split without breaking words
        words = text.split()
        parts: List[str] = []
        current: List[str] = []
        cur_len = 0
        for w in words:
            if cur_len + len(w) + 1 > max_chars and current:
                parts.append(" ".join(current))
                current = [w]
                cur_len = len(w)
            else:
                current.append(w)
                cur_len += len(w) + 1
        if current:
            parts.append(" ".join(current))
        return parts

    parts = []
    buf = ""
    for sent in sentences:
        sent = sent.strip()
        if not sent:
            continue
        if len(buf) + len(sent) + 1 > max_chars and buf:
            parts.append(buf.strip())
            buf = sent
        else:
            buf = f"{buf} {sent}".strip() if buf else sent
    if buf:
        parts.append(buf.strip())
    return parts


def _locate_matching_bbox(page: ExtractedPage, snippet: str) -> Optional[List[float]]:
    needle = re.sub(r"\s+", " ", snippet[:60]).strip().lower()
    if not needle:
        return None
    for block in page.text_blocks:
        hay = re.sub(r"\s+", " ", block.get("text", "")).strip().lower()
        if needle[:30] in hay:
            return block.get("bbox")
    return None


def segment_pages_into_chunks(
    pages: List[ExtractedPage],
    *,
    max_chunk_chars: int = 1250,
    min_chunk_chars: int = 60,
) -> List[SegmentedChunk]:
    """Segment extracted PDF pages into clause-aware chunks preserving page and heading metadata."""
    chunks: List[SegmentedChunk] = []
    current_section: Optional[str] = None
    current_clause_id: Optional[str] = None
    current_lines: List[str] = []
    current_page_start: Optional[int] = None
    current_page_end: Optional[int] = None
    page_lookup: Dict[int, ExtractedPage] = {p.page_number: p for p in pages}

    def flush() -> None:
        nonlocal current_lines, current_page_start, current_page_end
        combined = "\n".join(current_lines).strip()
        if not combined or current_page_start is None:
            current_lines = []
            return
        if len(combined) < min_chunk_chars and chunks and chunks[-1].page_number == current_page_start:
            # Merge tiny trailing fragment into previous chunk on same page if safe
            prev = chunks[-1]
            if len(prev.text) + len(combined) + 1 <= max_chunk_chars + 250:
                prev.text = f"{prev.text}\n{combined}".strip()
                prev.token_estimate = _estimate_tokens(prev.text)
                prev.page_end = max(prev.page_end, current_page_end or current_page_start)
                current_lines = []
                return

        subparts = _split_long_block_at_sentences(combined, max_chunk_chars)
        page_obj = page_lookup.get(current_page_start)
        for part_idx, part_text in enumerate(subparts):
            bbox = _locate_matching_bbox(page_obj, part_text) if page_obj else None
            cid = current_clause_id
            if cid and len(subparts) > 1 and part_idx > 0:
                cid = f"{cid}"
            chunks.append(
                SegmentedChunk(
                    chunk_index=len(chunks),
                    clause_id=cid,
                    section_heading=current_section,
                    page_number=current_page_start,
                    page_end=current_page_end or current_page_start,
                    text=part_text,
                    token_estimate=_estimate_tokens(part_text),
                    source_location={
                        "page_start": current_page_start,
                        "page_end": current_page_end or current_page_start,
                        "part_index": part_idx,
                        "bbox": bbox,
                    },
                )
            )
        current_lines = []
        current_page_start = None
        current_page_end = None

    for page in pages:
        raw_lines = [ln.strip() for ln in page.text.splitlines()]
        for line in raw_lines:
            if not line:
                continue
            # Skip running page footers like "Page 12 of 50" or "Confidential — Page 12"
            if re.match(r"^(?:Page\s+\d+\s*(?:of\s+\d+)?|Confidential\s*[—\-|]\s*Page\s+\d+)$", line, re.I):
                continue

            if ARTICLE_HEADING_RE.match(line) and len(line) <= 130:
                flush()
                current_section = line
                current_clause_id = None
                current_page_start = page.page_number
                current_page_end = page.page_number
                current_lines.append(line)
                continue

            sched_match = SCHEDULE_CLAUSE_RE.match(line)
            if sched_match:
                flush()
                sched_name = sched_match.group("sched").strip()
                num = sched_match.group("num").strip()
                current_clause_id = f"{sched_name} §{num}"
                if not current_section or not current_section.lower().startswith(sched_name.lower()):
                    current_section = sched_name
                current_page_start = page.page_number
                current_page_end = page.page_number
                current_lines.append(line)
                continue

            clause_match = CLAUSE_START_RE.match(line)
            if clause_match:
                flush()
                current_clause_id = clause_match.group("clause_id").strip()
                # Extract short clause title if present before period/colon/em-dash
                rest = clause_match.group("rest").strip()
                title_candidate = re.split(r"[.:\u2014\-]{1,2}\s+", rest, maxsplit=1)[0]
                if 2 <= len(title_candidate) <= 80 and len(title_candidate.split()) <= 10:
                    current_section = f"{current_clause_id} {title_candidate}"
                current_page_start = page.page_number
                current_page_end = page.page_number
                current_lines.append(line)
                continue

            if current_page_start is None:
                current_page_start = page.page_number
            current_page_end = page.page_number
            current_lines.append(line)

            # Flush if buffer grows large at a clean sentence boundary
            if sum(len(x) for x in current_lines) >= max_chunk_chars and line.endswith((".", ";", ":")):
                flush()

    flush()
    return chunks
