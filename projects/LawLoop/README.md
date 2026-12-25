<div align="center">

<img src="apps/web/public/icon-192.png" width="72" alt="LawLoop logo" />

# LawLoop

<!-- uc-header:start -->

<p align="center">
  <img src="https://img.shields.io/badge/College%20project-15131a?style=flat-square" alt="College project">
  <img src="https://img.shields.io/badge/Status-Live-2f8f5b?style=flat-square" alt="Status: Live">
  <img src="https://img.shields.io/badge/Next.js-30363d?style=flat-square" alt="Next.js">
  <img src="https://img.shields.io/badge/FastAPI-30363d?style=flat-square" alt="FastAPI">
  <img src="https://img.shields.io/badge/Gemini-30363d?style=flat-square" alt="Gemini">
</p>

<p align="center"><a href="https://web-production-8954eeae.up.railway.app/"><b>Open the live site</b></a> · <a href="presentation/LawLoop_Project_Report.pdf">Report</a> · <a href="../README.md">All projects</a></p>

<!-- uc-header:end -->


**Ask questions about your contracts and get answers you can check: every claim comes with its quotation, page and clause, and is verified before it is shown.**

Next.js · FastAPI · PyMuPDF · PDF.js · Google Gemini · PostgreSQL / pgvector · Railway

**[Live Application → https://web-production-8954eeae.up.railway.app/](https://web-production-8954eeae.up.railway.app/)**

<img src="docs/media/lawloop-demo.gif" width="860" alt="LawLoop walkthrough: overview, documents, PDF reader, verified answer, citation, clause explorer, review and evaluation" />

<sub>30-second walkthrough · <a href="docs/media/lawloop-demo.mp4">MP4 version</a></sub>

</div>

---

## Why LawLoop

AI assistants can read a contract quickly, but they can also state a deadline or amount the contract never mentions, and sound just as confident. LawLoop is built so that you never have to take an answer on trust:

- **Grounded:** answers come only from passages retrieved from the documents attached to that conversation.
- **Verified:** six deterministic checks, written in ordinary code and independent of the AI, confirm that every quotation exists on its cited page, that cited clauses exist and that numbers are supported. Only then is an answer marked *Verified*.
- **Honest:** when the document doesn't contain the answer, LawLoop says "not found" instead of guessing.
- **Reviewed:** weak answers go to a human Review Centre. The original AI answer is never overwritten, and every step is audited.

| Verified answer | Citation opens the original PDF |
|---|---|
| <img src="docs/media/chat-light.png" alt="Answer with evidence quotation and Verified status" /> | <img src="docs/media/citation-light.png" alt="PDF reader at page 5 with the quoted sentence highlighted" /> |
| **Documents shelf** | **Clause Explorer** |
| <img src="docs/media/documents-light.png" alt="Documents shelf with first-page covers" /> | <img src="docs/media/clauses-light.png" alt="Clause Explorer filtered by category" /> |

<details>
<summary>More screens (dark mode, Overview, Review Centre, Evaluation Lab, Settings)</summary>

| | |
|---|---|
| <img src="docs/media/overview-dark.png" alt="Overview in dark mode" /> | <img src="docs/media/viewer-dark.png" alt="PDF reader in dark mode" /> |
| <img src="docs/media/review-light.png" alt="Review Centre" /> | <img src="docs/media/evaluation-light.png" alt="Evaluation Lab" /> |
| <img src="docs/media/settings-light.png" alt="Settings with AI usage and demo readiness" /> | <img src="docs/media/audit-light.png" alt="Audit log" /> |

</details>

## Features

| | |
|---|---|
| **AI Assistant** | Conversations with their own history and attachments; rename, pin, archive, search. Retrieval is scoped to each conversation's documents. |
| **PDF reader** | The original PDF via PDF.js: thumbnails, search, zoom, fit width or page, fullscreen, download. Citations open the exact page with the quote highlighted. |
| **Library and Documents** | Upload PDF, DOCX, TXT, Markdown and CSV (type detected from content, duplicates detected). Scanned PDFs are flagged, as there is no OCR. |
| **Clause Explorer** | Clauses from every document in 10 categories (payment, termination, liability, confidentiality, indemnification, IP, dispute resolution, governing law, renewal, data protection), each linked to its page. |
| **Review Centre and Audit log** | Approve, correct, reject or escalate, with the original kept. Every upload, answer and decision is logged. |
| **Evaluation Lab** | A deterministic 50-page synthetic agreement with 30 ground-truth questions; answer, evidence and citation accuracy, hallucination and abstention rates, and 10-run consistency. Never runs on page load; shows its Gemini cost first. |
| **Overview and AI usage** | Live counts from the database and a per-day Gemini usage chart (requests, tokens, failures, 429s), with a configurable daily budget and a kill switch. |

## How it works

```
Upload ─▶ validate ─▶ extract pages (PyMuPDF) ─▶ chunk by clause ─▶ classify ─▶ embed (Gemini, 768-d)

Question ─▶ hybrid retrieval: 0.65 × semantic + 0.35 × lexical, top 6, this conversation only
         ─▶ Gemini answers in strict JSON (quotes, pages, clause ids)
         ─▶ evidence validator: 6 deterministic checks ─▶ verified, or routed to human review
         ─▶ audit log
```

The browser talks only to Next.js, which proxies `/api/*` to FastAPI. The session cookie is first-party and HTTP-only, and the Gemini key never leaves the server. Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Quick start (Windows PowerShell)

You need Python 3.11+, and Node.js 22+ with pnpm (`corepack enable`).

```powershell
# 1. Configuration: copy the example, then set SECRET_KEY (GEMINI_API_KEY may stay empty)
if (-not (Test-Path .env)) { Copy-Item .env.example .env }

# 2. API on http://localhost:8000
cd apps\api
python -m venv .venv; .\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000

# 3. Web on http://localhost:3000 (second terminal)
cd apps\web
pnpm install
pnpm dev
```

Open http://localhost:3000 and register. The first account becomes the administrator; there are no built-in demo accounts. Without a Gemini key, upload, the PDF reader, the clause index and search all work, and questions return a clear "AI not configured" message. Full guide: [docs/LOCAL_SETUP.md](docs/LOCAL_SETUP.md).

## Try it with real contracts

[`demo-docs/`](demo-docs/README.md) lists five public contracts: a Common Paper NDA and Cloud Service Agreement, two UnifyApps SaaS agreements and the Government of India's GeM procurement terms. Each comes with questions and their expected answers, including questions that should be refused. Fetch them with:

```powershell
.\demo-docs\download.ps1
```

## Protecting your Gemini quota

Opening pages never calls Gemini. Calls happen only when you upload (embeddings), ask a question, or confirm an evaluation run.

- `AI_CALLS_ENABLED=false` blocks every live call.
- `AI_DAILY_REQUEST_BUDGET` (or **Settings → AI usage**) sets a daily ceiling that is checked before each request.
- `python -m app.cli ai-smoke --yes` sends exactly one request to test your key.
- The test suite makes no live calls.

## Tests

```powershell
cd apps\api; python -m pytest -q                       # 55 backend tests
cd apps\web; pnpm typecheck; pnpm test; pnpm build     # type check, 24 frontend tests, production build
```

## Repository

```
apps/web               Next.js 15 app: UI, PDF reader, /api proxy
apps/api               FastAPI: auth, documents, RAG, validator, review, evaluation, usage
  ├─ ai/               Gemini client and usage guard, retriever, prompts, evaluation, pipelines
  ├─ document_processing/  extraction, chunking, clause classification, quality checks
  ├─ validators/       evidence validator and prompt-injection detection
  └─ migrations/       Alembic (idempotent)
demo-docs/             public demo contracts (download script, questions)
docs/                  architecture, setup, deployment, responsible AI, demo guide, reports
presentation/          examiner presentation (PPTX) and project report (DOCX, PDF)
infrastructure/        Dockerfiles and Railway configuration
```

## Documentation

| | |
|---|---|
| [Demo guide](docs/DEMO_GUIDE.md) | How to present LawLoop in ten minutes |
| [Architecture](docs/ARCHITECTURE.md) | Design decisions in depth |
| [Responsible AI](docs/RESPONSIBLE_AI.md) | Grounding, verification, injection defence, human review |
| [Railway deployment](docs/RAILWAY_DEPLOYMENT.md) | Services, variables, migrations |
| [Project defence](docs/PROJECT_DEFENCE.md) | Technical defence, competitor comparison, viva preparation |
| [Final refinement report](docs/FINAL_REFINEMENT_REPORT.md) | Latest changes, test results, known limitations |

## Disclaimer

LawLoop is a document-analysis aid. It does not provide legal advice, and verification shows where text appears in a document, not whether an interpretation is legally correct.

<!-- uc-footer:start -->

---

<p align="center"><a href="../README.md">← All projects</a> · <a href="../../README.md">University Chronicles</a> · Made by <a href="https://github.com/ZoroDev0">Zoro</a></p>

<!-- uc-footer:end -->
