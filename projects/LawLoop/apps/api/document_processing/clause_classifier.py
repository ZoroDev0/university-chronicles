from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Dict, List, Tuple

from document_processing.chunker import SegmentedChunk


CLAUSE_RULES: Dict[str, Dict[str, object]] = {
    "payment": {
        "heading_terms": ["payment", "fee", "fees", "invoicing", "billing", "compensation", "charges", "taxes", "pricing"],
        "body_patterns": [
            r"\binvoice[sd]?\b",
            r"\bremit\s+payment\b",
            r"\bpayment\s+terms?\b",
            r"\b(?:net|within)\s+(?:\w+\s*\()?\d+\)?\s+(?:calendar\s+|business\s+)?days?\b",
            r"\blate\s+(?:payment|fee|interest)\b",
            r"\b(?:USD|\$|EUR|GBP)\s?[\d,]+",
            r"\bfees?\s+(?:payable|due)\b",
            r"\bwithholding\s+tax(?:es)?\b",
        ],
    },
    "termination": {
        "heading_terms": ["termination", "suspension", "cancellation", "wind-down", "effect of termination"],
        "body_patterns": [
            r"\bterminat(?:e|ion)\s+for\s+(?:cause|convenience|material\s+breach)\b",
            r"\bcure\s+period\b",
            r"\bwritten\s+notice\s+of\s+termination\b",
            r"\bmaterial\s+breach\b",
            r"\bsuspend\s+(?:access|services)\b",
            r"\btransition\s+assistance\b",
            r"\bupon\s+termination\b",
        ],
    },
    "liability": {
        "heading_terms": ["liability", "limitation of liability", "damages", "super-cap", "disclaimer"],
        "body_patterns": [
            r"\blimitation\s+of\s+liability\b",
            r"\baggregate\s+(?:cumulative\s+)?liability\b",
            r"\bconsequential|incidental|punitive|indirect\s+damages\b",
            r"\b(?:liability|super)[\-\s]?cap\b",
            r"\bshall\s+not\s+exceed\b",
            r"\bexcluded\s+claims?\b",
            r"\buncapped\s+liability\b",
        ],
    },
    "confidentiality": {
        "heading_terms": ["confidentiality", "confidential information", "non-disclosure", "nda", "trade secrets"],
        "body_patterns": [
            r"\bconfidential\s+information\b",
            r"\bdisclosing\s+party\b",
            r"\breceiving\s+party\b",
            r"\bnon[\-\s]?disclosure\b",
            r"\btrade\s+secrets?\b",
            r"\breturn\s+or\s+destroy\b",
            r"\bsurvive\s+(?:expiration\s+or\s+)?termination\b",
        ],
    },
    "indemnification": {
        "heading_terms": ["indemnification", "indemnity", "third-party claims", "defense"],
        "body_patterns": [
            r"\bindemnif(?:y|ication|ied|ying)\b",
            r"\bdefend\s+and\s+hold\s+harmless\b",
            r"\bthird[\-\s]?party\s+claims?\b",
            r"\binfringement\s+claim\b",
            r"\bindemnifying\s+party\b",
        ],
    },
    "intellectual_property": {
        "heading_terms": ["intellectual property", "ip rights", "ownership", "license", "deliverables", "work product"],
        "body_patterns": [
            r"\bintellectual\s+property\b",
            r"\bbackground\s+ip\b",
            r"\bwork\s+(?:made\s+for\s+hire|product)\b",
            r"\bnon[\-\s]?exclusive(?:,\s+non[\-\s]?transferable)?\s+license\b",
            r"\bproprietary\s+rights?\b",
            r"\breverse\s+engineer\b",
            r"\bdeliverables?\b",
        ],
    },
    "dispute_resolution": {
        "heading_terms": ["dispute resolution", "arbitration", "mediation", "escalation", "equitable relief"],
        "body_patterns": [
            r"\bdispute\s+resolution\b",
            r"\bbinding\s+arbitration\b",
            r"\bmediation\b",
            r"\bexecutive\s+escalation\b",
            r"\b(?:AAA|JAMS|ICC|LCIA)\s+rules?\b",
            r"\binjunctive\s+(?:or\s+equitable\s+)?relief\b",
            r"\barbitrator[s]?\b",
        ],
    },
    "governing_law": {
        "heading_terms": ["governing law", "jurisdiction", "venue", "choice of law"],
        "body_patterns": [
            r"\bgoverning\s+law\b",
            r"\bgoverned\s+by\s+(?:and\s+construed\s+in\s+accordance\s+with\s+)?the\s+laws?\s+of\b",
            r"\bconflict\s+of\s+laws?\b",
            r"\bexclusive\s+jurisdiction\b",
            r"\bcourts?\s+located\s+in\b",
            r"\bstate\s+of\s+(?:delaware|new\s+york|california)\b",
        ],
    },
    "renewal": {
        "heading_terms": ["term and renewal", "renewal", "initial term", "auto-renewal", "term"],
        "body_patterns": [
            r"\binitial\s+term\b",
            r"\bautomatically\s+renew\b",
            r"\bauto[\-\s]?renewal\b",
            r"\bnon[\-\s]?renewal\s+notice\b",
            r"\brenewal\s+term\b",
            r"\bprice\s+(?:increase|uplift|cap)\b",
            r"\bsuccessive\s+(?:twelve|12)[\-\s]?month\b",
        ],
    },
    "data_protection": {
        "heading_terms": ["data protection", "privacy", "dpa", "personal data", "security", "sub-processor", "breach"],
        "body_patterns": [
            r"\bpersonal\s+data\b",
            r"\bdata\s+protection\b",
            r"\bdata\s+processing\s+(?:addendum|agreement)\b",
            r"\b(?:GDPR|CCPA|SOC\s*2|ISO\s*27001)\b",
            r"\bdata\s+breach\b",
            r"\bsub[\-\s]?processor[s]?\b",
            r"\bdata\s+controller\b",
            r"\bdata\s+processor\b",
            r"\bstandard\s+contractual\s+clauses\b",
        ],
    },
}


@dataclass
class ClassifiedClause:
    chunk_index: int
    clause_id: str
    category: str
    section_heading: str | None
    page_number: int
    excerpt: str
    confidence: float
    matched_signals: List[str]
    classification_method: str = "deterministic_rules"


def classify_chunk(chunk: SegmentedChunk) -> List[ClassifiedClause]:
    """Classify a segmented chunk strictly based on textual signals present in the document."""
    heading_lower = (chunk.section_heading or "").lower()
    text = chunk.text
    results: List[Tuple[str, float, List[str]]] = []

    for category, spec in CLAUSE_RULES.items():
        matched_signals: List[str] = []
        score = 0.0

        for hterm in spec["heading_terms"]:  # type: ignore[index]
            if hterm in heading_lower:
                score += 0.45
                matched_signals.append(f"heading:{hterm}")
                break

        for pattern in spec["body_patterns"]:  # type: ignore[index]
            m = re.search(pattern, text, re.IGNORECASE)
            if m:
                score += 0.22
                snippet = m.group(0).strip()
                if snippet not in matched_signals:
                    matched_signals.append(snippet)

        if score >= 0.42 and matched_signals:
            confidence = round(min(0.98, score), 3)
            results.append((category, confidence, matched_signals[:8]))

    # Keep top 2 relevant categories per chunk when multi-topic clauses occur
    results.sort(key=lambda item: item[1], reverse=True)
    top_matches = results[:2]

    clause_ref = chunk.clause_id or f"P{chunk.page_number}-C{chunk.chunk_index + 1}"
    excerpt = text[:650] + ("..." if len(text) > 650 else "")

    return [
        ClassifiedClause(
            chunk_index=chunk.chunk_index,
            clause_id=clause_ref,
            category=cat,
            section_heading=chunk.section_heading,
            page_number=chunk.page_number,
            excerpt=excerpt,
            confidence=conf,
            matched_signals=signals,
        )
        for cat, conf, signals in top_matches
    ]


def classify_chunks(chunks: List[SegmentedChunk]) -> List[ClassifiedClause]:
    classified: List[ClassifiedClause] = []
    for chunk in chunks:
        classified.extend(classify_chunk(chunk))
    return classified
