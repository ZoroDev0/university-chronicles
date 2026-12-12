from __future__ import annotations

from pathlib import Path
from unittest.mock import patch

from ai.evaluation.synthetic_agreement import generate_synthetic_agreement_pdf
from ai.gemini.client import GenerationResult
from app.schemas.domain import EvidenceItemSchema, GroundedAnswerPayload


class FakeGeminiClient:
    """Test double at the external Gemini API boundary — tests real RAG, validation, DB & HTTP."""

    def embed_texts(self, texts):
        return [[0.1] * 8 for _ in texts]

    def generate_grounded_answer(self, *, system_instruction, user_prompt, temperature=0.0, max_retries=2):
        q_lower = user_prompt.lower()
        if "buyout fee" in q_lower or "hire" in q_lower:
            payload = GroundedAnswerPayload(
                answer="Not found in the supplied document. No employee non-solicitation buyout fee exists.",
                status="not_found",
                confidence=0.92,
                evidence=[],
                reasoning_summary="No relevant clause in document.",
                requires_human_review=True,
            )
        else:
            payload = GroundedAnswerPayload(
                answer="Client must remit payment for all undisputed fees within 30 calendar days of invoice receipt.",
                status="supported",
                confidence=0.94,
                evidence=[
                    EvidenceItemSchema(
                        quote="Client shall remit payment for all undisputed fees within thirty (30) calendar days of the invoice receipt date",
                        clause_id="4.2",
                        page_number=11,
                    )
                ],
                reasoning_summary="Explicitly stated in Section 4.2 on page 11.",
                requires_human_review=False,
            )
        return GenerationResult(
            payload=payload,
            raw_json=payload.model_dump(),
            model_name="gemini-2.5-flash-test",
            latency_ms=42.5,
            prompt_tokens=320,
            completion_tokens=95,
        )


def _register_and_auth(client, email="counsel@lawloop.io", role="reviewer"):
    res = client.post(
        "/api/auth/register",
        json={
            "email": email,
            "full_name": "Claire Vance",
            "password": "StrongPassword123!",
            "role": role,
        },
    )
    assert res.status_code == 201
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_full_end_to_end_workflow(client, tmp_storage_dir: Path):
    # 1. Health check
    h = client.get("/health")
    assert h.status_code == 200
    assert h.json()["status"] == "ok"

    # 2. Auth register & me
    headers = _register_and_auth(client)
    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["email"] == "counsel@lawloop.io"

    # 3. Upload real synthetic 50-page PDF
    pdf_path = tmp_storage_dir / "msa.pdf"
    generate_synthetic_agreement_pdf(pdf_path)
    with pdf_path.open("rb") as f:
        up = client.post(
            "/api/documents/upload",
            headers=headers,
            files={"file": ("msa.pdf", f, "application/pdf")},
            data={"title": "Vanguard Alderbrook MSA"},
        )
    assert up.status_code == 201, up.text
    doc_data = up.json()
    doc_id = doc_data["id"]
    assert doc_data["status"] == "processed"
    assert doc_data["page_count"] == 50
    assert doc_data["clause_count"] >= 20

    # 4. In-document search & pages & clauses
    search = client.get(f"/api/documents/{doc_id}/search?q=Super-Cap", headers=headers)
    assert search.status_code == 200
    assert search.json()["total_matching_pages"] >= 1

    clauses = client.get(f"/api/clauses?document_id={doc_id}&category=payment", headers=headers)
    assert clauses.status_code == 200
    assert len(clauses.json()) >= 1

    # 5. Ask grounded question + abstention question via real workflow (mocking only Gemini network call)
    fake_gemini = FakeGeminiClient()
    with patch("ai.workflows.pipelines.get_gemini_client", return_value=fake_gemini):
        qa1 = client.post(
            "/api/assistant/ask",
            headers=headers,
            json={
                "document_id": doc_id,
                "question": "What is the payment deadline for undisputed invoices?",
            },
        )
        assert qa1.status_code == 200, qa1.text
        qa1_json = qa1.json()
        assert qa1_json["validation"]["validation_status"] == "verified"
        assert qa1_json["citations"][0]["matched_in_source"] is True

        # Abstention query -> auto-routed to Human Review Centre
        qa2 = client.post(
            "/api/assistant/ask",
            headers=headers,
            json={
                "document_id": doc_id,
                "question": "What buyout fee applies if Client hires Provider's engineers?",
            },
        )
        assert qa2.status_code == 200, qa2.text
        qa2_json = qa2.json()
        assert qa2_json["validation"]["validation_status"] == "not_found"
        assert qa2_json["review_id"] is not None

    # 6. Review Centre: Reviewer corrects response WITHOUT overwriting original_answer
    reviews = client.get("/api/reviews?decision=pending", headers=headers)
    assert reviews.status_code == 200
    assert len(reviews.json()) >= 1
    rev_id = reviews.json()[0]["id"]
    orig_text = reviews.json()[0]["original_answer"]

    dec = client.post(
        f"/api/reviews/{rev_id}/decision",
        headers=headers,
        json={
            "decision": "corrected",
            "approved_answer": "Confirmed by Legal: The Agreement contains no non-solicitation or hiring buyout clause.",
            "reviewer_comments": "Verified across Articles 1-18 and Schedules A-E.",
        },
    )
    assert dec.status_code == 200
    dec_json = dec.json()
    assert dec_json["decision"] == "corrected"
    assert dec_json["original_answer"] == orig_text  # Original preserved!
    assert "Confirmed by Legal" in dec_json["approved_answer"]

    # 7. Prompt Workspace: Inspect P01-P06 & create immutable v1.1.0
    prompts_res = client.get("/api/prompts", headers=headers)
    assert prompts_res.status_code == 200
    assert len(prompts_res.json()) == 6

    v_res = client.post(
        "/api/prompts/P03/versions",
        headers=headers,
        json={
            "version": "1.1.0",
            "role": "Grounded compliance assistant",
            "context": "Contract excerpts",
            "task": "Answer strictly with verbatim quotes",
            "constraints": ["Never fabricate clauses"],
            "examples": [],
            "output_format": "Strict JSON matching GroundedAnswerPayload",
            "change_notes": "Tightened abstention wording",
            "activate": False,
        },
    )
    assert v_res.status_code == 201

    # Duplicate version must be rejected (409)
    dup_res = client.post(
        "/api/prompts/P03/versions",
        headers=headers,
        json={
            "version": "1.1.0",
            "role": "Grounded compliance assistant",
            "context": "Contract excerpts",
            "task": "Answer strictly with verbatim quotes",
            "constraints": [],
            "examples": [],
            "output_format": "Strict JSON matching GroundedAnswerPayload",
        },
    )
    assert dup_res.status_code == 409

    # 8. Evaluation Lab: Bootstrap 50-page dataset + 30 test cases + 10-run reliability experiment
    boot = client.post("/api/evaluation/bootstrap", headers=headers)
    assert boot.status_code == 200
    ds_id = boot.json()["dataset_id"]
    assert boot.json()["case_count"] == 30

    ds_list = client.get("/api/evaluation/datasets", headers=headers)
    assert ds_list.status_code == 200
    q06_id = next(c["id"] for c in ds_list.json()[0]["cases"] if c["case_code"] == "Q06")

    with patch("ai.workflows.pipelines.get_gemini_client", return_value=fake_gemini):
        ten_run = client.post(
            f"/api/evaluation/datasets/{ds_id}/ten-run",
            headers=headers,
            json={"case_id": q06_id, "runs": 10, "top_k": 6, "temperature": 0.2},
        )
        assert ten_run.status_code == 200, ten_run.text
        ten_json = ten_run.json()
        assert ten_json["total_runs"] == 10
        assert ten_json["metrics"]["answer_correctness_rate"] == 1.0
        assert ten_json["metrics"]["semantic_consistency"] == 1.0

    # 9. Tool Comparison recording
    tc = client.post(
        "/api/evaluation/tool-comparisons",
        headers=headers,
        json={
            "case_id": q06_id,
            "tool_name": "ChatGPT Free Tier (Consumer Web)",
            "access_tier": "consumer_free_tier",
            "question_text": "What is the payment deadline for undisputed invoices?",
            "observed_answer": "30 calendar days from invoice receipt.",
            "evidence_provided": "No exact page citation unless explicitly prompted.",
            "accuracy_score": 0.9,
            "evidence_quality_score": 0.6,
            "hallucination_observed": False,
            "availability_notes": "Consumer web free tier has dynamic usage caps; API requires separate paid billing.",
        },
    )
    assert tc.status_code == 201

    # 10. Real Analytics & Audit Logs
    ov = client.get("/api/analytics/overview", headers=headers)
    assert ov.status_code == 200
    assert ov.json()["counts"]["total_documents"] >= 2
    assert ov.json()["counts"]["total_questions"] >= 12

    logs = client.get("/api/audit-logs", headers=headers)
    assert logs.status_code == 200
    assert len(logs.json()["items"]) >= 5
