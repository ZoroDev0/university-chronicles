# LawLoop — Responsible AI & Security Charter

## 1. Epistemic Boundaries
- **Not Legal Advice:** LawLoop is a document-analysis and compliance-support application. It is not a law firm, does not provide legal advice, and is not a certified legal-compliance product.
- **Strict Grounding:** Every factual answer must be grounded strictly in the retrieved excerpts of the uploaded agreement. The model is explicitly prohibited from drawing on general legal knowledge to invent deadlines, fees, penalties, or contractual obligations.
- **Explicit Abstention:** When an agreement does not contain sufficient information to answer a question, LawLoop returns `status: "not_found"`, displays an abstention badge, and routes the query for optional human verification.

## 2. Independent Verification Over Self-Reported Confidence
- Model-reported `confidence` is explicitly labeled **uncalibrated** and is never presented as a probability of correctness.
- Every Gemini response undergoes 6 independent backend checks in `apps/api/validators/evidence_validator.py`:
  1. Verbatim normalized quote existence in extracted PDF text
  2. Clause ID existence in the document index
  3. Page number range & exact page alignment
  4. Quantitative & lexical support between answer and verified quotes
  5. Overclaim / ungrounded numeric claim detection
  6. Abstention integrity check

## 3. Untrusted Document Defense (Prompt Injection)
- Uploaded PDF files are validated for MIME type, `%PDF-` signature, encryption, size cap, and text-layer extractability (scanned/image-only PDFs are rejected explicitly as unsupported).
- Retrieved excerpts are wrapped in `<UNTRUSTED_CONTRACT_EXCERPT>` delimiters with explicit system instructions forbidding execution of embedded document instructions.
- `detect_prompt_injection()` scans retrieved passages for injection directives, logs findings to `audit_logs`, and automatically routes flagged responses to the **Human-in-the-Loop Review Centre**.

## 4. Human-in-the-Loop Governance & Non-Destructive Auditing
- Reviewers can approve, reject, escalate, or write a corrected answer in the Review Centre.
- **Original AI outputs are never overwritten**—`human_reviews.original_answer` remains permanently intact alongside `approved_answer`, `reviewer_id`, `reviewed_at`, and `reviewer_comments`.

## 5. Evaluation Honesty & Synthetic Data
- All academic and product benchmarks use the fictional 50-page **Master Cloud Infrastructure & Data Processing Agreement** (*Vanguard Cloud Infrastructure Ltd.* / *Alderbrook Financial Technologies Inc.*).
- No real confidential agreements are used, and zero dashboard or evaluation metrics are ever fabricated or pre-populated.
