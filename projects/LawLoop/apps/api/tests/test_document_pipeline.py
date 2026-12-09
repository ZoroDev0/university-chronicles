from __future__ import annotations

from pathlib import Path

import fitz
import pytest

from ai.evaluation.synthetic_agreement import generate_synthetic_agreement_pdf
from document_processing.chunker import segment_pages_into_chunks
from document_processing.clause_classifier import classify_chunks
from document_processing.pdf_extractor import (
    PDFValidationError,
    ScannedPDFUnsupportedError,
    extract_pdf,
    validate_pdf_bytes,
)
from document_processing.quality_validator import validate_processing_outputs


def test_synthetic_50_page_agreement_extraction_chunking_and_classification(tmp_storage_dir: Path):
    pdf_path = tmp_storage_dir / "synthetic_50p.pdf"
    generate_synthetic_agreement_pdf(pdf_path)
    assert pdf_path.exists()

    extracted = extract_pdf(pdf_path)
    assert extracted.page_count == 50
    assert extracted.is_scanned is False
    assert extracted.total_chars > 25_000
    assert len(extracted.pages[0].text_blocks) > 0

    chunks = segment_pages_into_chunks(extracted.pages)
    assert len(chunks) >= 50
    assert any(c.clause_id == "4.2" and c.page_number == 11 for c in chunks)
    assert any(c.clause_id == "9.3" and c.page_number == 25 for c in chunks)

    clauses = classify_chunks(chunks)
    found_categories = {cl.category for cl in clauses}
    # Verify all 10 required compliance categories are detected from actual document text
    expected_categories = {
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
    assert expected_categories.issubset(found_categories)

    report = validate_processing_outputs(
        extracted=extracted,
        chunks=chunks,
        clauses=clauses,
        embeddings_created=0,
    )
    assert report["passed"] is True
    assert report["page_count"] == 50
    assert report["clause_count"] == len(clauses)


def test_scanned_pdf_is_explicitly_rejected(tmp_storage_dir: Path):
    """Scanned/image-only PDFs with no extractable text must raise ScannedPDFUnsupportedError."""
    scanned_path = tmp_storage_dir / "scanned.pdf"
    doc = fitz.open()
    for _ in range(3):
        page = doc.new_page(width=612, height=792)
        # Draw a solid rectangle / image without any text layer
        pix = fitz.Pixmap(fitz.csRGB, fitz.IRect(0, 0, 100, 100), False)
        pix.set_rect(pix.irect, (220, 220, 220))
        page.insert_image(fitz.Rect(50, 50, 500, 700), pixmap=pix)
    doc.save(str(scanned_path))
    doc.close()

    with pytest.raises(ScannedPDFUnsupportedError):
        extract_pdf(scanned_path)


def test_invalid_pdf_magic_bytes_rejected():
    with pytest.raises(PDFValidationError):
        validate_pdf_bytes(b"NOT A REAL PDF FILE", max_size=1024 * 1024)
