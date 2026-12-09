"""Final-refinement guarantees: PDF streaming, zero live AI in tests, usage accounting, budget,
honest quota reporting, overview fields and embedding reuse. No live Gemini calls are made."""
from __future__ import annotations

from types import SimpleNamespace

import fitz  # PyMuPDF
import pytest

from ai.gemini.client import GeminiBudgetExceededError, GeminiClient, GeminiLiveCallsDisabledError
from app.core.config import get_settings
from app.core.database import SessionLocal
from app.models.entities import AIUsageEvent, AppSetting, Document
from tests.helpers import register


def _pdf_bytes(pages: int = 3) -> bytes:
    doc = fitz.open()
    for i in range(pages):
        page = doc.new_page()
        page.insert_text((72, 90), f"Section {i + 1}. Payment is due within 30 days of invoice.", fontsize=12)
    data = doc.tobytes()
    doc.close()
    return data


def _upload_pdf(client, headers, pages=3, name="agreement.pdf") -> dict:
    res = client.post(
        "/api/documents/upload",
        headers=headers,
        files={"file": (name, _pdf_bytes(pages), "application/pdf")},
    )
    assert res.status_code == 201, res.text
    return res.json()


# ------------------------------------------------------------------ PDF streaming


def test_original_pdf_is_streamed_inline_with_correct_type_and_page_count(client):
    h = register(client, "owner@example.com")
    doc = _upload_pdf(client, h, pages=7)
    assert doc["page_count"] == 7

    res = client.get(f"/api/documents/{doc['id']}/file", headers=h)
    assert res.status_code == 200
    assert res.headers["content-type"] == "application/pdf"
    assert res.headers["content-disposition"].startswith("inline")
    assert res.headers.get("accept-ranges") == "bytes"
    assert res.content.startswith(b"%PDF")
    # The bytes served are the original file: PyMuPDF sees the same page count.
    assert fitz.open(stream=res.content, filetype="pdf").page_count == 7
    assert "storage" not in res.headers.get("content-disposition", "")  # no internal paths leak


def test_pdf_supports_byte_ranges_and_explicit_download(client):
    h = register(client, "ranges@example.com")
    doc = _upload_pdf(client, h)
    part = client.get(f"/api/documents/{doc['id']}/file", headers={**h, "Range": "bytes=0-99"})
    assert part.status_code == 206
    assert part.headers["content-range"].startswith("bytes 0-99/")
    assert len(part.content) == 100

    dl = client.get(f"/api/documents/{doc['id']}/file?download=1", headers=h)
    assert dl.headers["content-disposition"].startswith("attachment")


def test_pdf_requires_authentication_and_ownership(client):
    owner = register(client, "a@example.com")
    doc = _upload_pdf(client, owner)

    client.cookies.clear()
    assert client.get(f"/api/documents/{doc['id']}/file").status_code == 401

    intruder = register(client, "b@example.com")  # second account: analyst, not the owner
    res = client.get(f"/api/documents/{doc['id']}/file", headers=intruder)
    assert res.status_code == 404  # not 403: ids cannot be probed


# ------------------------------------------------------------------ Gemini quota protection


def test_automated_tests_cannot_make_live_gemini_calls(monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "gemini_api_key", "a-key-that-must-never-be-used")
    with pytest.raises(GeminiLiveCallsDisabledError):
        GeminiClient()._get_client()


class _FakeModels:
    def __init__(self):
        self.calls = 0

    def generate_content(self, *, model, contents, config):
        self.calls += 1
        usage = SimpleNamespace(prompt_token_count=120, candidates_token_count=30, total_token_count=150)
        return SimpleNamespace(text="A general answer.", usage_metadata=usage)


def _client_with_fake(monkeypatch) -> tuple[GeminiClient, _FakeModels]:
    settings = get_settings()
    monkeypatch.setattr(settings, "gemini_api_key", "test-key")
    monkeypatch.setattr(settings, "allow_live_ai_in_tests", True)  # the fake below stands in for the network
    gc = GeminiClient()
    models = _FakeModels()
    gc._client = SimpleNamespace(models=models)
    return gc, models


def test_usage_metadata_is_persisted_per_request(client, monkeypatch):
    gc, models = _client_with_fake(monkeypatch)
    gc.generate_text(system_instruction="s", history=[], prompt="hi")
    with SessionLocal() as db:
        events = db.query(AIUsageEvent).all()
    assert len(events) == 1
    e = events[0]
    assert (e.operation, e.status, e.input_tokens, e.output_tokens, e.total_tokens) == ("general_answer", "ok", 120, 30, 150)


def test_daily_budget_blocks_requests_before_they_are_sent(client, monkeypatch):
    gc, models = _client_with_fake(monkeypatch)
    with SessionLocal() as db:
        db.add(AppSetting(key="ai_budget", value={"daily_requests": 1}))
        db.commit()
    gc.generate_text(system_instruction="s", history=[], prompt="first")
    with pytest.raises(GeminiBudgetExceededError):
        gc.generate_text(system_instruction="s", history=[], prompt="second")
    assert models.calls == 1  # the second request never reached the provider


def test_ai_kill_switch_stops_live_calls(monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "gemini_api_key", "test-key")
    monkeypatch.setattr(settings, "ai_calls_enabled", False)
    assert settings.gemini_configured is False
    with pytest.raises(Exception, match="AI_CALLS_ENABLED"):
        GeminiClient()._get_client()


# ------------------------------------------------------------------ usage summary / overview


def test_usage_summary_reports_observed_usage_and_never_invents_quota(client):
    h = register(client, "admin@example.com")
    with SessionLocal() as db:
        db.add(AIUsageEvent(operation="grounded_answer", model_name="m", status="ok", input_tokens=10, output_tokens=5, total_tokens=15))
        db.add(AIUsageEvent(operation="grounded_answer", model_name="m", status="rate_limited"))
        db.commit()
    res = client.get("/api/usage/summary?days=7", headers=h)
    assert res.status_code == 200
    body = res.json()
    assert len(body["series"]) == 7
    assert body["totals"]["requests"] == 2
    assert body["totals"]["rate_limited"] == 1
    assert body["totals"]["total_tokens"] == 15
    assert body["provider_quota"]["available"] is False
    assert "remaining" not in body["provider_quota"]
    assert body["budget"]["daily_requests"] is None


def test_usage_summary_is_empty_without_records(client):
    h = register(client, "empty@example.com")
    body = client.get("/api/usage/summary", headers=h).json()
    assert body["totals"]["requests"] == 0
    assert body["all_time_requests"] == 0


def test_only_admins_can_set_the_demo_budget(client):
    admin = register(client, "first@example.com")  # first account becomes admin
    analyst = register(client, "second@example.com")
    assert client.put("/api/usage/budget", json={"daily_requests": 25}, headers=analyst).status_code == 403
    res = client.put("/api/usage/budget", json={"daily_requests": 25}, headers=admin)
    assert res.status_code == 200
    assert res.json()["daily_requests"] == 25
    assert res.json()["source"] == "administrator"
    cleared = client.put("/api/usage/budget", json={"daily_requests": None}, headers=admin).json()
    assert cleared["daily_requests"] is None


def test_overview_metrics_come_from_the_database(client):
    h = register(client, "metrics@example.com")
    empty = client.get("/api/analytics/overview", headers=h).json()
    assert empty["counts"]["total_documents"] == 0
    assert empty["recent_reviews"] == [] and empty["processing_failures"] == []
    _upload_pdf(client, h)
    after = client.get("/api/analytics/overview", headers=h).json()
    assert after["counts"]["total_documents"] == 1


def test_evaluation_pages_do_not_start_runs_on_read(client):
    h = register(client, "eval@example.com")
    assert client.get("/api/evaluation/datasets", headers=h).status_code == 200
    assert client.get("/api/evaluation/experiments", headers=h).status_code == 200
    with SessionLocal() as db:
        assert db.query(AIUsageEvent).count() == 0


# ------------------------------------------------------------------ embedding reuse


class _CountingEmbedder:
    def __init__(self):
        self.texts: list[str] = []

    def embed_texts(self, texts):
        self.texts.extend(texts)
        return [[0.2] * 8 for _ in texts]


def test_reprocessing_reuses_embeddings_for_unchanged_text(client):
    from ai.workflows.pipelines import run_document_ingestion_workflow

    h = register(client, "reuse@example.com")
    doc = _upload_pdf(client, h, pages=4)
    embedder = _CountingEmbedder()
    with SessionLocal() as db:
        d = db.get(Document, doc["id"])
        run_document_ingestion_workflow(db, document=d, gemini_client=embedder)
        db.commit()
        first = len(embedder.texts)
        assert first > 0
        run_document_ingestion_workflow(db, document=d, gemini_client=embedder)
        db.commit()
    assert len(embedder.texts) == first  # second pass sent nothing new


# ------------------------------------------------------------------ SQLite write lock


def test_other_requests_can_write_while_gemini_is_answering(client):
    """A grounded answer must not hold the database write lock during the Gemini call.

    Regression: the question row was flushed before generation, so SQLite's single
    write lock was held for the whole (often 20-90 s) call. Creating a conversation
    in another tab then failed with 500, and usage events could not be recorded.
    """
    import sqlite3
    from unittest.mock import patch

    from app.core.database import engine
    from tests.helpers import RecordingGemini, upload_text

    class _WritesDuringCall(RecordingGemini):
        probe = False

        def generate_grounded_answer(self, **kw):
            if not self.probe:  # first turn seeds prompt versions (which commits); probe the next one
                return super().generate_grounded_answer(**kw)
            # A separate connection with no busy wait: it fails at once if a lock is held.
            path = engine.url.database
            con = sqlite3.connect(path, timeout=0)
            try:
                con.execute("INSERT INTO app_settings (key, value, updated_at) VALUES ('lock-probe', '1', '2026-01-01')")
                con.commit()
            finally:
                con.close()
            return super().generate_grounded_answer(**kw)

    h = register(client, "lock@example.com")
    doc = upload_text(client, h, "terms.txt", "Services Agreement. 4.2 Payment Terms. The Client shall remit payment within thirty days of invoice.")
    conv = client.post("/api/conversations", headers=h, json={"document_ids": [doc["id"]]}).json()
    fake = _WritesDuringCall()
    with patch("ai.workflows.pipelines.get_gemini_client", return_value=fake), patch(
        "app.services.conversations.get_gemini_client", return_value=fake
    ):
        for probe in (False, True):
            fake.probe = probe
            res = client.post(
                f"/api/conversations/{conv['id']}/messages",
                headers=h,
                json={"content": "What are the payment terms?", "document_ids": []},
            )
            assert res.status_code in (200, 201), res.text
    assert res.status_code in (200, 201), res.text
    with SessionLocal() as db:
        from app.models.entities import AppSetting

        assert db.get(AppSetting, "lock-probe") is not None


# ------------------------------------------------------------------ 429 messages


def test_rate_limit_message_names_the_quota_and_wait():
    from ai.gemini.client import _classify

    class _Google429(Exception):
        code = 429

    base = (
        "429 RESOURCE_EXHAUSTED. Quota exceeded for metric: generate_content_free_tier_requests. "
        "Please retry in 41.3s. [{'quotaId': 'GenerateRequestsPer%sPerProjectPerModel-FreeTier'}]"
    )
    daily = _classify(_Google429(base % "Day"))
    minute = _classify(_Google429(base % "Minute"))
    plain = _classify(_Google429("429 Too Many Requests"))
    assert "daily" in daily.user_message and "midnight Pacific" in daily.user_message
    assert "per-minute" in minute.user_message and "41 seconds" in minute.user_message
    assert plain.user_message.startswith("The AI service is rate limited")
    assert {daily.code, minute.code, plain.code} == {"rate_limited"}  # still counted as 429s in usage
