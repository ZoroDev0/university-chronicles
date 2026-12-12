"""Shared test doubles. Only the external Gemini network boundary is faked; retrieval,
validation, persistence and HTTP handling all run for real."""
from __future__ import annotations

import re
from typing import List, Optional

from ai.gemini.client import GenerationResult, TextGenerationResult
from app.schemas.domain import EvidenceItemSchema, GroundedAnswerPayload

EXCERPT_RE = re.compile(
    r'<UNTRUSTED_CONTRACT_EXCERPT document_ref="(?P<ref>D\d+)"[^>]*?page="(?P<page>\d+)"[^>]*>\n(?P<text>.*?)\n</UNTRUSTED_CONTRACT_EXCERPT>',
    re.DOTALL,
)


class RecordingGemini:
    """Answers by quoting the first retrieved sentence that contains `keyword` (from the question)."""

    def __init__(self, *, fail_with: Optional[Exception] = None, wrong_ref: bool = False, wrong_page: bool = False):
        self.fail_with = fail_with
        self.wrong_ref = wrong_ref
        self.wrong_page = wrong_page
        self.grounded_calls: List[dict] = []
        self.text_calls: List[dict] = []

    def embed_texts(self, texts):
        return [[0.1] * 8 for _ in texts]

    def generate_grounded_answer(self, *, system_instruction, user_prompt, temperature=0.0, max_retries=2, model_name=None):
        self.grounded_calls.append({"system": system_instruction, "prompt": user_prompt, "model": model_name})
        if self.fail_with:
            raise self.fail_with
        question = re.search(r"USER QUESTION: (.*)", user_prompt).group(1)
        keyword = max(re.findall(r"[A-Za-z]{5,}", question), key=len).lower()
        for m in EXCERPT_RE.finditer(user_prompt):
            for sentence in re.split(r"(?<=[.!?])\s+", m.group("text")):
                if keyword in sentence.lower():
                    ref = m.group("ref")
                    page = int(m.group("page"))
                    if self.wrong_ref:
                        ref = "D1" if ref != "D1" else "D2"
                    if self.wrong_page:
                        page += 1
                    payload = GroundedAnswerPayload(
                        answer=sentence.strip(),
                        status="supported",
                        confidence=0.95,
                        evidence=[EvidenceItemSchema(quote=sentence.strip(), page_number=page, document_ref=ref)],
                        reasoning_summary="Quoted directly.",
                        requires_human_review=False,
                    )
                    return _result(payload)
        payload = GroundedAnswerPayload(
            answer="The supplied documents do not contain this information.",
            status="not_found",
            confidence=0.9,
            evidence=[],
            requires_human_review=True,
        )
        return _result(payload)

    def generate_text(self, *, system_instruction, history, prompt, temperature=0.4, model_name=None):
        self.text_calls.append({"system": system_instruction, "history": history, "prompt": prompt, "model": model_name})
        if self.fail_with:
            raise self.fail_with
        return TextGenerationResult(text=f"General answer to: {prompt}", model_name=model_name or "gemini-test", latency_ms=5.0, prompt_tokens=10, completion_tokens=8)


def _result(payload: GroundedAnswerPayload) -> GenerationResult:
    return GenerationResult(
        payload=payload,
        raw_json=payload.model_dump(),
        model_name="gemini-test",
        latency_ms=12.0,
        prompt_tokens=100,
        completion_tokens=40,
    )


def register(client, email: str, name: str = "Test User", password: str = "StrongPassword123!") -> dict:
    res = client.post("/api/auth/register", json={"email": email, "full_name": name, "password": password})
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def upload_text(client, headers: dict, filename: str, text: str, title: Optional[str] = None) -> dict:
    data = {"title": title} if title else {}
    res = client.post(
        "/api/documents/upload",
        headers=headers,
        files={"file": (filename, text.encode("utf-8"), "application/octet-stream")},
        data=data,
    )
    assert res.status_code in (200, 201), res.text
    return res.json()
