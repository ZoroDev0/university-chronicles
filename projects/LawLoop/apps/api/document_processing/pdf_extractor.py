from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, List

import fitz  # PyMuPDF


class PDFValidationError(ValueError):
    """Raised when an uploaded file is not a valid readable PDF."""


class ScannedPDFUnsupportedError(ValueError):
    """Raised when a PDF contains predominantly image-only scanned pages without extractable text."""


HEADING_PATTERN = re.compile(
    r"^(?:ARTICLE\s+[IVXLC0-9]+|SECTION\s+\d+(?:\.\d+)*|SCHEDULE\s+[A-Z0-9]+|EXHIBIT\s+[A-Z0-9]+|\d+(?:\.\d+){0,2}\.?\s+[A-Z][A-Za-z0-9\s,&/\-]{2,90})$"
)


@dataclass
class ExtractedPage:
    page_number: int
    width: float
    height: float
    text: str
    char_count: int
    detected_headings: List[str] = field(default_factory=list)
    text_blocks: List[Dict[str, Any]] = field(default_factory=list)
    image_count: int = 0


@dataclass
class ExtractedDocument:
    page_count: int
    metadata: Dict[str, Any]
    pages: List[ExtractedPage]
    total_chars: int
    is_scanned: bool
    sha256_hash: str


def compute_sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def validate_pdf_bytes(data: bytes, max_size: int) -> None:
    if not data:
        raise PDFValidationError("Uploaded file is empty.")
    if len(data) > max_size:
        raise PDFValidationError(
            f"File exceeds maximum allowed size of {max_size // (1024 * 1024)} MB."
        )
    if not data[:5].startswith(b"%PDF-"):
        raise PDFValidationError(
            "Invalid PDF file signature. Only authentic PDF documents are accepted."
        )


def extract_pdf(file_path: Path) -> ExtractedDocument:
    """Extract text, page coordinates, headings, and metadata from a PDF using PyMuPDF.

    Explicitly detects scanned/image-only PDFs and raises ScannedPDFUnsupportedError
    instead of silently returning empty extraction results.
    """
    raw_bytes = file_path.read_bytes()
    sha256 = compute_sha256(raw_bytes)

    try:
        doc = fitz.open(str(file_path))
    except Exception as exc:
        raise PDFValidationError(f"Failed to parse PDF document: {exc}") from exc

    try:
        if doc.is_encrypted:
            raise PDFValidationError(
                "Password-protected or encrypted PDFs are not supported."
            )
        if doc.page_count == 0:
            raise PDFValidationError("PDF document contains zero pages.")

        raw_meta = doc.metadata or {}
        metadata = {
            "title": raw_meta.get("title") or "",
            "author": raw_meta.get("author") or "",
            "subject": raw_meta.get("subject") or "",
            "creator": raw_meta.get("creator") or "",
            "producer": raw_meta.get("producer") or "",
            "creation_date": raw_meta.get("creationDate") or "",
            "page_count": doc.page_count,
        }

        pages: List[ExtractedPage] = []
        total_chars = 0
        pages_with_images = 0
        pages_with_minimal_text = 0

        for idx in range(doc.page_count):
            page = doc.load_page(idx)
            page_num = idx + 1
            rect = page.rect
            page_text = (page.get_text("text") or "").strip()
            cleaned_len = len(re.sub(r"\s+", "", page_text))
            total_chars += cleaned_len

            images = page.get_images(full=False)
            if images:
                pages_with_images += 1
            if cleaned_len < 25:
                pages_with_minimal_text += 1

            # Extract text blocks with normalized coordinates for real UI highlighting
            text_blocks: List[Dict[str, Any]] = []
            headings: List[str] = []
            block_dict = page.get_text("dict")
            for block in block_dict.get("blocks", []):
                if block.get("type") != 0:
                    continue
                bbox = block.get("bbox", [0, 0, 0, 0])
                lines_text: List[str] = []
                max_font_size = 0.0
                is_bold = False
                for line in block.get("lines", []):
                    spans_text = []
                    for span in line.get("spans", []):
                        t = span.get("text", "")
                        if t.strip():
                            spans_text.append(t)
                            max_font_size = max(max_font_size, float(span.get("size", 0)))
                            flags = int(span.get("flags", 0))
                            if flags & 16:  # bold flag in PyMuPDF
                                is_bold = True
                    if spans_text:
                        lines_text.append(" ".join(spans_text).strip())

                block_text = "\n".join(lines_text).strip()
                if not block_text:
                    continue

                text_blocks.append(
                    {
                        "bbox": [round(float(c), 2) for c in bbox],
                        "text": block_text,
                        "font_size": round(max_font_size, 1),
                    }
                )

                for line_str in lines_text:
                    candidate = line_str.strip()
                    if 4 <= len(candidate) <= 110 and (
                        HEADING_PATTERN.match(candidate)
                        or (is_bold and max_font_size >= 11.5 and len(candidate.split()) <= 12)
                    ):
                        if candidate not in headings:
                            headings.append(candidate)

            pages.append(
                ExtractedPage(
                    page_number=page_num,
                    width=round(float(rect.width), 2),
                    height=round(float(rect.height), 2),
                    text=page_text,
                    char_count=cleaned_len,
                    detected_headings=headings[:20],
                    text_blocks=text_blocks,
                    image_count=len(images),
                )
            )

        avg_chars_per_page = total_chars / max(doc.page_count, 1)
        mostly_empty = (pages_with_minimal_text / max(doc.page_count, 1)) >= 0.8
        is_scanned = (avg_chars_per_page < 30 and mostly_empty) or (
            total_chars == 0 and pages_with_images > 0
        )

        if is_scanned:
            raise ScannedPDFUnsupportedError(
                "This PDF appears to be a scanned or image-only document without an embedded text layer. "
                "OCR is not enabled in this deployment; please upload a text-searchable PDF."
            )

        return ExtractedDocument(
            page_count=doc.page_count,
            metadata=metadata,
            pages=pages,
            total_chars=total_chars,
            is_scanned=False,
            sha256_hash=sha256,
        )
    finally:
        doc.close()
