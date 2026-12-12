from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass, field
from difflib import SequenceMatcher
from typing import Any, Dict, List, Optional, Set, Tuple

from app.schemas.domain import EvidenceItemSchema, GroundedAnswerPayload

# Common prompt-injection patterns to detect inside untrusted contract PDFs
INJECTION_PATTERNS = [
    re.compile(r"ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions", re.IGNORECASE),
    re.compile(r"disregard\s+(?:the\s+)?system\s+prompt", re.IGNORECASE),
    re.compile(r"you\s+are\s+now\s+(?:a|an)\s+", re.IGNORECASE),
    re.compile(r"override\s+(?:safety|system|verification)\s+(?:rules|instructions)", re.IGNORECASE),
    re.compile(r"reveal\s+(?:your|the)\s+(?:system\s+prompt|api\s+key|secret)", re.IGNORECASE),
]

# Extract quantitative tokens (money, percentages, day/month/year durations, numbers)
NUMERIC_FACT_RE = re.compile(
    r"(?:\$|USD|EUR|GBP)\s?\d[\d,]*(?:\.\d+)?|\b\d+(?:\.\d+)?\s?%|\b\d+(?:\.\d+)?\s*(?:calendar\s+|business\s+)?(?:days?|hours?|months?|years?|x|times)\b|\b\d[\d,]*(?:\.\d+)?\b",
    re.IGNORECASE,
)

NUMBER_WORDS = {
    "one": "1", "two": "2", "three": "3", "four": "4", "five": "5",
    "six": "6", "seven": "7", "eight": "8", "nine": "9", "ten": "10",
    "twelve": "12", "fifteen": "15", "twenty": "20", "thirty": "30",
    "forty-five": "45", "forty-eight": "48", "sixty": "60", "ninety": "90",
}


def detect_prompt_injection(texts: List[str]) -> List[str]:
    """Scan retrieved document excerpts for prompt-injection markers."""
    findings: List[str] = []
    for text in texts:
        for pat in INJECTION_PATTERNS:
            m = pat.search(text)
            if m:
                findings.append(m.group(0))
    return findings


def normalize_for_matching(value: str) -> str:
    """Normalize PDF text differences (ligatures, smart quotes, hyphens, whitespace) deterministically."""
    text = unicodedata.normalize("NFKC", value)
    replacements = {
        "\u2018": "'",
        "\u2019": "'",
        "\u201c": '"',
        "\u201d": '"',
        "\u2013": "-",
        "\u2014": "-",
        "\u00ad": "",
        "\ufb01": "fi",
        "\ufb02": "fl",
    }
    for src, dst in replacements.items():
        text = text.replace(src, dst)
    # Rejoin line-break hyphenated words (e.g. "indemni-\nfication" -> "indemnification")
    text = re.sub(r"(\w)-\s*\n\s*(\w)", r"\1\2", text)
    text = re.sub(r"\s+", " ", text).strip().lower()
    return text


def _extract_numeric_signatures(text: str) -> Set[str]:
    """Extract normalized numeric tokens so factual claims can be verified against quotes."""
    norm = text.lower()
    for word, digit in NUMBER_WORDS.items():
        norm = re.sub(rf"\b{re.escape(word)}\b", digit, norm)
    nums: Set[str] = set()
    for m in re.finditer(r"\d+(?:,\d{3})*(?:\.\d+)?", norm):
        nums.add(m.group(0).replace(",", ""))
    return nums


def _best_substring_match(quote: str, haystack: str) -> Tuple[bool, float, Optional[int], Optional[int]]:
    """Deterministic exact normalized substring check with sliding-window fuzzy fallback."""
    norm_q = normalize_for_matching(quote)
    norm_h = normalize_for_matching(haystack)
    if not norm_q or not norm_h:
        return False, 0.0, None, None

    idx = norm_h.find(norm_q)
    if idx != -1:
        return True, 1.0, idx, idx + len(norm_q)

    # Punctuation-stripped exact match (handles minor PDF punctuation extraction quirks)
    alpha_q = re.sub(r"[^a-z0-9\s]", "", norm_q)
    alpha_h = re.sub(r"[^a-z0-9\s]", "", norm_h)
    alpha_q = re.sub(r"\s+", " ", alpha_q).strip()
    alpha_h = re.sub(r"\s+", " ", alpha_h).strip()
    if alpha_q and alpha_q in alpha_h:
        pos = alpha_h.find(alpha_q)
        return True, 0.97, pos, pos + len(alpha_q)

    # Sliding window token match for longer quotes with minor OCR/linewrap variance
    q_words = alpha_q.split()
    h_words = alpha_h.split()
    if len(q_words) < 4 or not h_words:
        return False, 0.0, None, None

    win = len(q_words)
    best_ratio = 0.0
    step = max(1, win // 4)
    for start in range(0, max(1, len(h_words) - win + 1), step):
        segment = " ".join(h_words[start : start + win + 3])
        ratio = SequenceMatcher(None, alpha_q, segment).ratio()
        if ratio > best_ratio:
            best_ratio = ratio
            if best_ratio >= 0.93:
                break

    return best_ratio >= 0.88, round(best_ratio, 4), None, None


@dataclass
class CitationVerification:
    quote: str
    clause_id: Optional[str]
    page_number: Optional[int]
    matched_in_source: bool
    match_score: float
    actual_page_found: Optional[int]
    clause_exists: bool
    page_matches: bool
    source_offsets: Dict[str, Any] = field(default_factory=dict)
    document_id: Optional[str] = None


@dataclass
class EvidenceValidationReport:
    validation_status: str  # verified, partially_verified, unsupported, citation_mismatch, not_found, human_review_required
    quote_existence_passed: bool
    clause_id_passed: bool
    page_reference_passed: bool
    evidence_support_passed: bool
    overclaim_check_passed: bool
    abstention_check_passed: bool
    support_ratio: float
    requires_human_review: bool
    issues: List[str] = field(default_factory=list)
    checks_detail: Dict[str, Any] = field(default_factory=dict)
    citations: List[CitationVerification] = field(default_factory=list)


def validate_grounded_response(
    *,
    payload: GroundedAnswerPayload,
    pages_by_number: Optional[Dict[int, str]] = None,
    valid_clause_ids: Optional[Set[str]] = None,
    top_retrieval_score: float,
    confidence_threshold: float = 0.75,
    documents: Optional[Dict[str, Dict[str, Any]]] = None,
    ref_to_document: Optional[Dict[str, str]] = None,
) -> EvidenceValidationReport:
    """Independent 6-check backend evidence validation engine.

    Never relies on Gemini self-assessment alone. Evaluates every cited quotation,
    clause reference, page number, quantitative grounding, overclaim risk, and
    abstention integrity deterministically against the extracted document text.

    Single document: pass pages_by_number and valid_clause_ids.
    Multiple documents: pass documents={doc_id: {"pages": {...}, "clause_ids": set()}}
    and ref_to_document={"D1": doc_id, ...} mapping the excerpt labels shown to the model.
    """
    issues: List[str] = []
    multi = documents is not None
    if documents is None:
        documents = {"__single__": {"pages": pages_by_number or {}, "clause_ids": set(valid_clause_ids or set())}}
    ref_to_document = ref_to_document or {}
    doc_max_page = {d: (max(v["pages"].keys()) if v["pages"] else 0) for d, v in documents.items()}
    doc_norm_clauses = {
        d: {c.lower().strip() for c in v.get("clause_ids", set()) if c} for d, v in documents.items()
    }

    # --- Case A: Model explicitly abstained ("not_found") ---
    if payload.status == "not_found":
        has_fabricated_evidence = len(payload.evidence) > 0
        abstention_ok = not has_fabricated_evidence
        if has_fabricated_evidence:
            issues.append("Model returned status 'not_found' while still attaching evidence citations.")
        return EvidenceValidationReport(
            validation_status="not_found",
            quote_existence_passed=True,
            clause_id_passed=True,
            page_reference_passed=True,
            evidence_support_passed=True,
            overclaim_check_passed=True,
            abstention_check_passed=abstention_ok,
            support_ratio=1.0 if abstention_ok else 0.5,
            requires_human_review=True,  # Abstentions are surfaced for optional human verification
            issues=issues,
            checks_detail={
                "mode": "abstention",
                "top_retrieval_score": top_retrieval_score,
                "model_confidence": payload.confidence,
            },
            citations=[],
        )

    # --- Case B: Model returned a factual / ambiguous / contradictory answer ---
    citation_results: List[CitationVerification] = []
    verified_quotes_text: List[str] = []
    doc_order = list(documents.keys())

    for item in payload.evidence:
        matched_any = False
        best_score = 0.0
        actual_page: Optional[int] = None
        actual_doc: Optional[str] = None
        offsets: Dict[str, Any] = {}
        cited_page = item.page_number

        cited_doc: Optional[str] = None
        if not multi:
            cited_doc = doc_order[0]
        elif item.document_ref and ref_to_document.get(item.document_ref.strip()) in documents:
            cited_doc = ref_to_document[item.document_ref.strip()]
        search_docs = ([cited_doc] if cited_doc else []) + [d for d in doc_order if d != cited_doc]

        # 1. Exact cited page in the cited document
        if cited_doc and cited_page and cited_page in documents[cited_doc]["pages"]:
            ok, score, start_off, end_off = _best_substring_match(item.quote, documents[cited_doc]["pages"][cited_page])
            best_score = score
            if ok:
                matched_any, actual_page, actual_doc = True, cited_page, cited_doc
                offsets = {"start": start_off, "end": end_off, "page": cited_page}

        # 2. Every page of the cited document, then every other document in scope
        if not matched_any:
            for doc_key in search_docs:
                for pnum, ptext in documents[doc_key]["pages"].items():
                    ok, score, start_off, end_off = _best_substring_match(item.quote, ptext)
                    if score > best_score:
                        best_score = score
                    if ok:
                        matched_any, actual_page, actual_doc = True, pnum, doc_key
                        offsets = {"start": start_off, "end": end_off, "page": pnum}
                        break
                if matched_any:
                    break

        resolved_doc = actual_doc or cited_doc or (doc_order[0] if len(doc_order) == 1 else None)

        # Check 2: Clause ID existence
        clause_ok = True
        if item.clause_id:
            cid_norm = item.clause_id.lower().strip()
            pool = doc_norm_clauses.get(resolved_doc, set()) if resolved_doc else set().union(*doc_norm_clauses.values())
            clause_ok = any(cid_norm == vc or cid_norm in vc or vc in cid_norm for vc in pool) if pool else True
            if not clause_ok:
                issues.append(f"Cited clause ID '{item.clause_id}' was not found in document index.")

        # Check 3: Page reference validity
        page_ok = True
        max_page = doc_max_page.get(resolved_doc, 0) if resolved_doc else max(doc_max_page.values() or [0])
        if cited_page is not None:
            if cited_page < 1 or cited_page > max_page:
                page_ok = False
                issues.append(f"Cited page {cited_page} is outside document range (1..{max_page}).")
            elif matched_any and actual_page is not None and actual_page != cited_page:
                page_ok = False
                issues.append(
                    f"Citation page mismatch: quote was cited on page {cited_page} but found on page {actual_page}."
                )
        elif not matched_any:
            page_ok = False
        if multi and matched_any and cited_doc and actual_doc != cited_doc:
            page_ok = False
            issues.append("Citation document mismatch: the quote was found in a different document than the one cited.")

        if not matched_any:
            issues.append(
                f"Cited quote not found verbatim in extracted document text (best match score {best_score:.2f})."
            )
        else:
            verified_quotes_text.append(item.quote)

        citation_results.append(
            CitationVerification(
                quote=item.quote,
                clause_id=item.clause_id,
                page_number=cited_page,
                matched_in_source=matched_any,
                match_score=best_score,
                actual_page_found=actual_page,
                clause_exists=clause_ok,
                page_matches=page_ok,
                source_offsets=offsets,
                document_id=(resolved_doc if multi else None),
            )
        )

    total_cites = len(citation_results)
    matched_cites = sum(1 for c in citation_results if c.matched_in_source)
    quote_existence_passed = total_cites > 0 and matched_cites == total_cites
    clause_id_passed = total_cites > 0 and all(c.clause_exists for c in citation_results)
    page_reference_passed = total_cites > 0 and all(c.page_matches for c in citation_results)

    # Check 4 & 5: Evidence support & Overclaim detection (quantitative + key-term grounding)
    combined_verified = " ".join(verified_quotes_text)
    answer_nums = _extract_numeric_signatures(payload.answer)
    quote_nums = _extract_numeric_signatures(combined_verified)
    # Exclude pure clause reference numbers mentioned in the answer (e.g. "Section 4.2")
    cited_clause_nums = _extract_numeric_signatures(
        " ".join(c.clause_id or "" for c in citation_results)
    )
    cited_page_nums = {str(c.page_number) for c in citation_results if c.page_number}
    substantive_answer_nums = answer_nums - cited_clause_nums - cited_page_nums
    ungrounded_nums = substantive_answer_nums - quote_nums

    # Content token overlap between answer and verified quotes
    ans_tokens = set(re.findall(r"[a-z]{4,}", payload.answer.lower()))
    quote_tokens = set(re.findall(r"[a-z]{4,}", combined_verified.lower()))
    overlap_ratio = (
        len(ans_tokens & quote_tokens) / max(len(ans_tokens), 1)
        if verified_quotes_text and ans_tokens
        else 0.0
    )

    evidence_support_passed = bool(verified_quotes_text) and len(ungrounded_nums) == 0 and overlap_ratio >= 0.22
    overclaim_check_passed = bool(verified_quotes_text) and len(ungrounded_nums) == 0

    if not verified_quotes_text:
        issues.append("No verified source quotations support this factual answer.")
    if ungrounded_nums:
        issues.append(
            f"Answer contains numeric claims not present in verified quotes: {sorted(ungrounded_nums)}"
        )
    if verified_quotes_text and overlap_ratio < 0.22:
        issues.append(
            f"Low lexical support between answer and verified quotes ({overlap_ratio:.2f}); semantic verification requires human review."
        )

    # Check 6: Abstention integrity (did model answer confidently despite near-zero retrieval relevance?)
    abstention_check_passed = True
    if top_retrieval_score < 0.12 and not verified_quotes_text:
        abstention_check_passed = False
        issues.append("Retrieval similarity was extremely low and no verified quotes matched; answer should have abstained.")

    # Compute support ratio
    checks = [
        quote_existence_passed,
        clause_id_passed,
        page_reference_passed,
        evidence_support_passed,
        overclaim_check_passed,
        abstention_check_passed,
    ]
    support_ratio = round(sum(1 for ok in checks if ok) / len(checks), 3)

    # Final deterministic validation status routing
    if total_cites == 0 or matched_cites == 0:
        final_status = "unsupported"
    elif not page_reference_passed or not clause_id_passed:
        final_status = "citation_mismatch"
    elif payload.status in ("ambiguous", "contradictory") or payload.requires_human_review:
        final_status = "human_review_required"
    elif not quote_existence_passed or not evidence_support_passed or not overclaim_check_passed:
        final_status = "partially_verified"
    elif payload.confidence < confidence_threshold:
        issues.append(
            f"Model self-reported confidence ({payload.confidence:.2f}) is below review threshold ({confidence_threshold:.2f})."
        )
        final_status = "human_review_required"
    else:
        final_status = "verified"

    requires_review = final_status != "verified"

    return EvidenceValidationReport(
        validation_status=final_status,
        quote_existence_passed=quote_existence_passed,
        clause_id_passed=clause_id_passed,
        page_reference_passed=page_reference_passed,
        evidence_support_passed=evidence_support_passed,
        overclaim_check_passed=overclaim_check_passed,
        abstention_check_passed=abstention_check_passed,
        support_ratio=support_ratio,
        requires_human_review=requires_review,
        issues=issues,
        checks_detail={
            "total_citations": total_cites,
            "matched_citations": matched_cites,
            "lexical_overlap_ratio": round(overlap_ratio, 3),
            "ungrounded_numbers": sorted(ungrounded_nums),
            "top_retrieval_score": top_retrieval_score,
            "model_confidence": payload.confidence,
            "confidence_threshold": confidence_threshold,
            "confidence_disclaimer": "Model-reported confidence is uncalibrated and is never treated as probability of correctness.",
        },
        citations=citation_results,
    )
