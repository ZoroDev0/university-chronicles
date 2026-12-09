"""Format detection and text extraction for every supported upload type.

Supported: PDF (PyMuPDF), DOCX (stdlib zip + XML parser), TXT, Markdown, CSV (stdlib csv).

The file type is decided from the extension AND the file's actual bytes; the
browser-supplied MIME type is never trusted. Every extractor returns the same
ExtractedDocument structure used by the PDF pipeline, so chunking, clause
classification, embeddings, retrieval and evidence validation work unchanged.

Non-paginated formats (TXT, Markdown, CSV, DOCX without page-break markers)
are split into "virtual pages" at paragraph/row boundaries so citations remain
precise and clickable. doc_metadata["page_model"] records which model applies.
"""
from __future__ import annotations

import csv
import io
import re
import zipfile
from pathlib import Path
from typing import List, Optional, Tuple

from document_processing.pdf_extractor import (
    ExtractedDocument,
    ExtractedPage,
    PDFValidationError,
    compute_sha256,
    extract_pdf,
)


class UnsupportedFileError(PDFValidationError):
    """Raised when an upload is not one of the supported formats (or lies about its type)."""


class DocumentExtractionError(PDFValidationError):
    """Raised when a supported file cannot be read or contains no extractable text."""


FILE_TYPES = {
    "pdf": {"extensions": {".pdf"}, "mime": "application/pdf", "label": "PDF"},
    "docx": {
        "extensions": {".docx"},
        "mime": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "label": "Word document",
    },
    "txt": {"extensions": {".txt"}, "mime": "text/plain", "label": "Plain text"},
    "md": {"extensions": {".md", ".markdown"}, "mime": "text/markdown", "label": "Markdown"},
    "csv": {"extensions": {".csv"}, "mime": "text/csv", "label": "CSV"},
}
MIME_TO_TYPE = {spec["mime"]: key for key, spec in FILE_TYPES.items()}
SUPPORTED_EXTENSIONS = sorted({ext for spec in FILE_TYPES.values() for ext in spec["extensions"]})

VIRTUAL_PAGE_CHARS = 3200
CSV_ROWS_PER_PAGE = 40
MAX_DOCX_UNCOMPRESSED = 200 * 1024 * 1024  # zip-bomb guard


def file_type_from_mime(mime: str) -> str:
    return MIME_TO_TYPE.get((mime or "").lower(), "pdf")


def _decode_text(data: bytes) -> str:
    if data.startswith(b"\xef\xbb\xbf"):
        return data[3:].decode("utf-8")
    if data.startswith((b"\xff\xfe", b"\xfe\xff")):
        return data.decode("utf-16")
    if b"\x00" in data[:8192]:
        raise UnsupportedFileError("This file looks binary, not text. Upload a UTF-8 text, Markdown or CSV file.")
    try:
        return data.decode("utf-8")
    except UnicodeDecodeError:
        text = data.decode("cp1252", errors="strict") if _is_cp1252(data) else None
        if text is None:
            raise UnsupportedFileError("The text encoding could not be read. Save the file as UTF-8 and try again.")
        return text


def _is_cp1252(data: bytes) -> bool:
    try:
        data.decode("cp1252")
        return True
    except UnicodeDecodeError:
        return False


def detect_file_type(filename: str, data: bytes) -> str:
    """Return the canonical type key, verifying the bytes match the extension."""
    if not data:
        raise UnsupportedFileError("The uploaded file is empty.")
    ext = Path(filename or "").suffix.lower()
    file_type = next((k for k, spec in FILE_TYPES.items() if ext in spec["extensions"]), None)
    if file_type is None:
        raise UnsupportedFileError(
            f"'{ext or 'no extension'}' files are not supported. Upload PDF, DOCX, TXT, Markdown or CSV."
        )

    if file_type == "pdf":
        if not data[:1024].lstrip().startswith(b"%PDF-"):
            raise UnsupportedFileError("This file has a .pdf extension but is not a valid PDF.")
    elif file_type == "docx":
        if not data.startswith(b"PK\x03\x04"):
            raise UnsupportedFileError("This file has a .docx extension but is not a Word document. (Legacy .doc is not supported.)")
        try:
            with zipfile.ZipFile(io.BytesIO(data)) as zf:
                names = set(zf.namelist())
                if "word/document.xml" not in names or "[Content_Types].xml" not in names:
                    raise UnsupportedFileError("This archive is not a valid Word (.docx) document.")
                if sum(i.file_size for i in zf.infolist()) > MAX_DOCX_UNCOMPRESSED:
                    raise UnsupportedFileError("This Word document expands beyond the safe size limit.")
        except zipfile.BadZipFile as exc:
            raise UnsupportedFileError("This Word document is corrupted and cannot be opened.") from exc
    else:
        if data.startswith((b"%PDF-", b"PK\x03\x04")):
            raise UnsupportedFileError(f"This file has a {ext} extension but contains binary data.")
        _decode_text(data)  # raises if not decodable text
    return file_type


# --------------------------------------------------------------------------------------
# Pagination helpers
# --------------------------------------------------------------------------------------
def _paginate_paragraphs(paragraphs: List[str], max_chars: int = VIRTUAL_PAGE_CHARS) -> List[List[str]]:
    pages: List[List[str]] = []
    current: List[str] = []
    size = 0
    for para in paragraphs:
        if current and size + len(para) > max_chars:
            pages.append(current)
            current, size = [], 0
        current.append(para)
        size += len(para) + 1
    if current:
        pages.append(current)
    return pages


def _build_document(
    page_texts: List[Tuple[str, List[str]]],
    *,
    data: bytes,
    metadata: dict,
) -> ExtractedDocument:
    pages: List[ExtractedPage] = []
    total = 0
    for idx, (text, headings) in enumerate(page_texts, start=1):
        text = text.strip()
        char_count = len(re.sub(r"\s+", "", text))
        total += char_count
        pages.append(
            ExtractedPage(
                page_number=idx,
                width=0.0,
                height=0.0,
                text=text,
                char_count=char_count,
                detected_headings=headings[:20],
                text_blocks=[],
            )
        )
    if total == 0:
        raise DocumentExtractionError("The document does not contain any extractable text.")
    metadata = {**metadata, "page_count": len(pages)}
    return ExtractedDocument(
        page_count=len(pages),
        metadata=metadata,
        pages=pages,
        total_chars=total,
        is_scanned=False,
        sha256_hash=compute_sha256(data),
    )


# --------------------------------------------------------------------------------------
# Extractors
# --------------------------------------------------------------------------------------
MD_HEADING_RE = re.compile(r"^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$")


def _extract_plain(data: bytes, *, markdown: bool) -> ExtractedDocument:
    text = _decode_text(data).replace("\r\n", "\n").replace("\r", "\n")
    paragraphs = [p.strip("\n") for p in re.split(r"\n\s*\n", text) if p.strip()]
    page_groups = _paginate_paragraphs(paragraphs)
    page_texts = []
    for group in page_groups:
        headings = []
        if markdown:
            for para in group:
                for line in para.splitlines():
                    m = MD_HEADING_RE.match(line)
                    if m:
                        headings.append(m.group(1))
        page_texts.append(("\n\n".join(group), headings))
    return _build_document(
        page_texts,
        data=data,
        metadata={"format": "markdown" if markdown else "text", "page_model": "virtual"},
    )


def _extract_csv(data: bytes) -> ExtractedDocument:
    text = _decode_text(data)
    sample = text[:8192]
    try:
        dialect = csv.Sniffer().sniff(sample, delimiters=",;\t|")
    except csv.Error:
        dialect = csv.excel
    rows = list(csv.reader(io.StringIO(text), dialect))
    rows = [r for r in rows if any(cell.strip() for cell in r)]
    if not rows:
        raise DocumentExtractionError("The CSV file contains no rows.")
    header = [h.strip() or f"Column {i + 1}" for i, h in enumerate(rows[0])]
    body = rows[1:] if len(rows) > 1 else []

    page_texts = []
    for start in range(0, max(len(body), 1), CSV_ROWS_PER_PAGE):
        chunk = body[start : start + CSV_ROWS_PER_PAGE]
        lines = [f"Columns: {' | '.join(header)}"]
        for offset, row in enumerate(chunk):
            row_no = start + offset + 2  # spreadsheet-style row number (header is row 1)
            pairs = [f"{header[i] if i < len(header) else f'Column {i + 1}'}: {cell.strip()}" for i, cell in enumerate(row) if cell.strip()]
            lines.append(f"Row {row_no}. " + "; ".join(pairs))
        page_texts.append(("\n".join(lines), []))
    return _build_document(
        page_texts,
        data=data,
        metadata={
            "format": "csv",
            "page_model": "virtual",
            "row_count": len(body),
            "columns": header[:50],
            "rows_per_page": CSV_ROWS_PER_PAGE,
        },
    )


W_NS = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
DC_NS = "{http://purl.org/dc/elements/1.1/}"


def _extract_docx(path: Path, data: bytes) -> ExtractedDocument:
    """Parse word/document.xml directly (stdlib only: zipfile + ElementTree).

    No native XML library is required, which keeps the container slim and avoids
    lxml DLL issues on locked-down Windows machines. Body order is preserved so
    tables stay in position, and Word's own page-break markers are used for page
    numbers when present.
    """
    import xml.etree.ElementTree as ET

    try:
        with zipfile.ZipFile(io.BytesIO(data)) as zf:
            root = ET.fromstring(zf.read("word/document.xml"))
            core = ET.fromstring(zf.read("docProps/core.xml")) if "docProps/core.xml" in zf.namelist() else None
    except (KeyError, zipfile.BadZipFile, ET.ParseError) as exc:
        raise DocumentExtractionError(f"The Word document could not be read: {exc}") from exc

    body = root.find(W_NS + "body")
    if body is None:
        raise DocumentExtractionError("The Word document has no body content.")

    def para_text(p) -> str:
        parts = []
        for node in p.iter():
            if node.tag == W_NS + "t" and node.text:
                parts.append(node.text)
            elif node.tag == W_NS + "tab":
                parts.append(" ")
        return "".join(parts).strip()

    pages: List[Tuple[List[str], List[str]]] = [([], [])]
    saw_page_markers = False
    for child in list(body):
        if child.tag == W_NS + "p":
            has_break = child.find(".//" + W_NS + "lastRenderedPageBreak") is not None or any(
                br.get(W_NS + "type") == "page" for br in child.iter(W_NS + "br")
            )
            if has_break and pages[-1][0]:
                saw_page_markers = True
                pages.append(([], []))
            text = para_text(child)
            if not text:
                continue
            style_el = child.find(W_NS + "pPr/" + W_NS + "pStyle")
            style = (style_el.get(W_NS + "val") if style_el is not None else "") or ""
            pages[-1][0].append(text)
            if style.lower().startswith(("heading", "title")):
                pages[-1][1].append(text)
        elif child.tag == W_NS + "tbl":
            for row in child.iter(W_NS + "tr"):
                cells = [" ".join(para_text(p) for p in cell.iter(W_NS + "p")).strip() for cell in row.findall(W_NS + "tc")]
                if any(cells):
                    pages[-1][0].append(" | ".join(cells))

    if saw_page_markers:
        page_texts = [("\n".join(paras), heads) for paras, heads in pages if paras]
        page_model = "word_page_breaks"
    else:
        all_paras = [p for paras, _ in pages for p in paras]
        all_heads = {h for _, heads in pages for h in heads}
        page_texts = [
            ("\n".join(group), [p for p in group if p in all_heads]) for group in _paginate_paragraphs(all_paras)
        ]
        page_model = "virtual"

    def core_value(tag: str) -> str:
        if core is None:
            return ""
        el = core.find(tag)
        return (el.text or "").strip() if el is not None else ""

    return _build_document(
        page_texts,
        data=data,
        metadata={
            "format": "docx",
            "page_model": page_model,
            "title": core_value(DC_NS + "title"),
            "author": core_value(DC_NS + "creator"),
            "subject": core_value(DC_NS + "subject"),
        },
    )


def extract_document(file_path: Path, file_type: str) -> ExtractedDocument:
    """Dispatch to the extractor for file_type. Raises PDFValidationError subclasses on failure."""
    if file_type == "pdf":
        doc = extract_pdf(file_path)
        doc.metadata = {**doc.metadata, "format": "pdf", "page_model": "pdf_pages"}
        return doc
    data = file_path.read_bytes()
    if file_type == "docx":
        return _extract_docx(file_path, data)
    if file_type == "csv":
        return _extract_csv(data)
    if file_type in ("txt", "md"):
        return _extract_plain(data, markdown=file_type == "md")
    raise UnsupportedFileError(f"Unsupported document type: {file_type}")


def describe_file_type(file_type: Optional[str]) -> str:
    return FILE_TYPES.get(file_type or "", {}).get("label", "Document")
