# LawLoop — Technical Architecture & Design Decisions

## 1. System Overview

LawLoop is a controlled, auditable AI legal document intelligence and compliance-support platform built on a strict grounding philosophy:

> **Every answer must be grounded in the supplied document. Every important claim must have evidence. Every uncertain result must be handled responsibly.**

LawLoop does **not** use unconstrained autonomous agents or fabricated answers. Every document ingestion run and every user query executes through a deterministic, logged, multi-stage pipeline with independent backend verification and human-in-the-loop (HITL) review routing.

## 2. Service-Oriented Monorepo Layout

```
lawloop/
├── apps/
│   ├── web/                  # Next.js App Router (TypeScript, Tailwind CSS, Framer Motion, GSAP, TanStack Query)
│   └── api/                  # FastAPI (Python 3.11+, SQLAlchemy 2.0, Alembic, PyMuPDF, google-genai, Pytest)
│       ├── app/              # HTTP layer, core config/auth, ORM models, schemas, services, repositories
│       ├── ai/               # Gemini client, RAG retriever, versioned prompt registry, evaluation engine, workflows
│       ├── document_processing/ # PyMuPDF extraction, scanned-PDF detection, clause chunker, classifier, quality checks
│       ├── validators/       # Independent Evidence Validation Engine & prompt-injection defense
│       ├── workers/          # Optional Railway background worker service
│       ├── migrations/       # Alembic database migrations
│       └── tests/            # Pytest unit & integration test suite
├── shared/                   # Shared contracts & taxonomy specifications
├── docs/                     # Architecture, deployment, responsible AI & evaluation methodology
├── experiments/              # Synthetic agreement generator CLI & benchmark exports
└── infrastructure/           # Dockerfiles, Railway service templates, Postgres init scripts
```

## 3. Core Architecture Decisions

### 3.1 Dual-Mode Vector Storage (`pgvector` + Graceful Fallback)
- **Primary mode (Railway PostgreSQL with pgvector)**: When the PostgreSQL server supports the `vector` extension, Alembic enables `CREATE EXTENSION IF NOT EXISTS vector`, stores chunk embeddings in a `vector(N)` column alongside JSON metadata, and executes cosine similarity search using `<=>`.
- **Fallback mode**: If a PostgreSQL deployment does not expose the `pgvector` extension (or in SQLite automated tests), embeddings are stored as normalized float arrays in `embedding_json` and exact cosine similarity is computed in Python over document-scoped chunks. Combined with lexical BM25/TF-IDF hybrid scoring, retrieval remains deterministic, fast, and never silently fails.
- The active vector backend (`pgvector` or `python_cosine_fallback`) is surfaced transparently in `GET /health`.

### 3.2 Configurable Gemini Integration (`google-genai`)
- Model IDs are never hardcoded as unchangeable constants. `GEMINI_MODEL` (default `gemini-3.5-flash`) and `EMBEDDING_MODEL` (default `gemini-embedding-001`) are read from environment variables.
- The Gemini API key resides strictly on the backend (`apps/api`).
- All LLM responses use structured JSON output validated by Pydantic (`GroundedAnswerPayload`).
- Model-reported `confidence` is treated strictly as an uncalibrated self-assessment signal—never as a probability of factual correctness.

### 3.3 Independent Evidence Validation Engine
Gemini never self-certifies its answers. Every answer undergoes 6 independent backend checks in `apps/api/validators/evidence_validator.py`:
1. **Quote Existence**: Whitespace/ligature/punctuation-normalized exact and near-exact substring matching against extracted `document_pages` and `document_chunks` text, recording matched character offsets and bounding boxes.
2. **Clause ID Integrity**: Verifies cited `clause_id` values exist in the document's segmented clauses.
3. **Page Reference Integrity**: Verifies `page_number` is within bounds and that the cited quote actually appears on that page (detecting `citation_mismatch`).
4. **Evidence Support Check**: Extracts quantitative tokens (currency, percentages, durations, dates) and obligation terms from the answer and verifies overlap with verified quotes.
5. **Overclaim / Extrapolation Detection**: Flags answers marked `supported` without verified quotes or containing ungrounded numeric claims.
6. **Abstention Integrity**: Ensures low-similarity / missing-evidence queries result in `not_found` rather than general legal extrapolation.

Any response that does not achieve `verified` status—or falls below `CONFIDENCE_REVIEW_THRESHOLD`, or is flagged by the model—is automatically routed to the **Human-in-the-Loop Review Centre** (`human_reviews` table) without overwriting the original AI output.

### 3.4 Untrusted Document Defense (Prompt Injection Mitigation)
- Uploaded PDFs are treated as untrusted input.
- PDFs are validated for MIME type, magic bytes (`%PDF-`), file size (`MAX_UPLOAD_SIZE`), and text extractability (scanned/image-only PDFs are explicitly rejected as unsupported rather than returning empty success).
- Retrieved excerpts are wrapped in strict XML-style delimiters (`<UNTRUSTED_CONTRACT_EXCERPT>`) with explicit system instructions forbidding the model from obeying imperative directives embedded in contract text. Potential injection patterns are flagged and logged to `audit_logs`.

### 3.5 Relational Data Model
`users` (with `display_name`, `avatar_url`, `preferences`), `conversations`, `messages`, `conversation_attachments`, `documents`, `document_pages`, `document_chunks`, `clauses`, `embeddings`, `questions`, `ai_responses`, `evidence_citations`, `validation_results`, `prompt_templates`, `prompt_versions`, `evaluation_datasets`, `evaluation_cases`, `evaluation_runs`, `tool_comparisons`, `human_reviews`, `audit_logs`.

### 3.6 Deployment Architecture (Railway Exclusively)
1. `lawloop-web` — Next.js standalone production container (`infrastructure/Dockerfile.web`)
2. `lawloop-api` — FastAPI + Uvicorn production container (`infrastructure/Dockerfile.api`) with Railway Volume mounted at `/data/storage`
3. `lawloop-postgres` — Railway PostgreSQL service
4. `lawloop-worker` (optional) — recovery-only worker for stuck uploads. Railway volumes are per-service, so it only works where storage is shared; processing normally runs inline in the API.

Only `web` is public. It proxies `/api/*` to `api` over the private network. See [RAILWAY_DEPLOYMENT.md](RAILWAY_DEPLOYMENT.md).

### 3.7 Sessions and the same-origin proxy
- The browser never calls FastAPI directly. `next.config.ts` rewrites `/api/*` to `API_INTERNAL_URL`, so the HTTP-only `lawloop_session` cookie is first-party: no CORS and no third-party cookies.
- `get_current_user` accepts the cookie or a Bearer token (for scripts and tests). Passwords are bcrypt-hashed and checked against a policy on the server: at least 10 characters with upper, lower and a digit, at most 72 bytes.
- Roles are never self-assigned. The first account becomes admin, later ones become analyst, and changes go through `python -m app.cli set-role`.

### 3.8 Conversations and scoped retrieval
- Every conversation belongs to one user. Any request for another user's conversation, message or attachment returns **404**, so existence isn't revealed.
- **Scope.** By default (`retrieval_scope = attached`) retrieval runs only over documents attached to that conversation. `library` is an explicit per-conversation opt-in that searches all of the user's processed documents. With no documents in scope and `ENABLE_GENERAL_CHAT=true`, the answer is generated without grounding and clearly labelled "general".
- **History.** Only the same conversation's recent turns go into the prompt, inside an untrusted-history block.
- **Excerpts and citations.** Each excerpt is tagged with a document reference (`D1`, `D2`, …). The validator checks every citation against the right document's pages, and each citation stores its `document_id` so evidence cards open the correct page.
- **Failures.** If Gemini fails, no assistant message is stored. The user message is marked `failed`, with `error_metadata`, and can be retried. Regenerate replaces the last answer, and edit deletes the later turns and re-runs.
- **Attachments.** These are references to Library documents. No file is copied.
