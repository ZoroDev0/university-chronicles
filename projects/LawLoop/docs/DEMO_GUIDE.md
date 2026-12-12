# Demo guide

How to start LawLoop and present it in about ten minutes.

## 1. Start it locally (Windows PowerShell)

The full first‑time setup is in [LOCAL_SETUP.md](LOCAL_SETUP.md). After that, every demo needs two terminals.

```powershell
# Terminal 1: API (FastAPI) on http://localhost:8000
cd apps\api
.\.venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --port 8000
```

```powershell
# Terminal 2: web (Next.js) on http://localhost:3000
cd apps\web
pnpm dev
```

Open http://localhost:3000 and sign in with the account you registered. There are no demo accounts.

- The API applies new database migrations when it starts, so restart it after pulling changes.
- To reach the Evaluation Lab and the budget settings, your account needs the administrator role: `python -m app.cli set-role --email you@example.com --role admin` (run in `apps\api`).

## 2. Before the audience arrives

1. Open **Settings → Demo readiness**. Every row should be green: API server, database, Gemini key present with live calls enabled, documents indexed, PDF viewer loaded. This check makes no Gemini call.
2. Upload two or three contracts from [DEMO_CONTRACTS.md](DEMO_CONTRACTS.md) and wait until each shows **Ready**. Indexing makes embedding requests; do it now, not on stage.
3. Optional: confirm the key with exactly one request using `python -m app.cli ai-smoke --yes`.
4. Optional: set a daily budget under **Settings → AI usage** (for example 100 requests) so a runaway demo cannot exhaust your quota.

## 3. Suggested flow

| Step | Where | What to show |
|---|---|---|
| 1 | **Overview** | Four live counts from the database, then the Gemini usage chart: requests and tokens per day, as recorded by LawLoop. Point out that Google does not expose remaining quota, so the chart shows observed usage and the configured budget, and links to AI Studio for the provider view. |
| 2 | **Documents** | The shelf with real first‑page covers. Open a contract: the original PDF renders with thumbnails, page navigation, zoom, fit‑width and fit‑page, search, text selection, download and fullscreen. |
| 3 | **AI Assistant** | Start a new conversation, attach one contract and ask a question from DEMO_CONTRACTS.md. Show the structured answer, confidence and evidence status. |
| 4 | Citation | Click a citation. The PDF opens at the cited page with the quoted text highlighted. |
| 5 | Refusal | Ask something the contract does not cover. LawLoop answers that the evidence is insufficient instead of inventing an answer. |
| 6 | Multi‑document | Attach both UnifyApps agreements and ask for a comparison. Each claim cites its own document. |
| 7 | **Clause Explorer** | Filter by category (termination, liability, confidentiality, …). Each row opens the PDF page. |
| 8 | **Review Centre** | Low‑confidence answers wait for a human. Approve, correct, reject or escalate; the original answer is kept next to the correction. |
| 9 | **Audit Logs** | Every upload, question and review decision is recorded. |
| 10 | **Advanced → Evaluation Lab** | Explain the metrics. Running it is optional. It never runs on page load, and the confirmation dialog shows the estimated number of Gemini calls first. |

## 4. Protecting your Gemini quota

- Opening any page, including Overview and Evaluation Lab, never calls Gemini.
- Calls happen only when you upload or reprocess a document (embeddings; unchanged text reuses stored vectors), ask a question, or run an evaluation that you confirm.
- `AI_CALLS_ENABLED=false` in the root `.env` turns every live call off. The rest of the app keeps working, and questions return a clear "AI not configured" message.
- When the daily budget is reached, or Google returns 429, the assistant shows a plain message and no partial answer.
- Automated tests make zero live calls.

## 5. The deployed version (Railway)

Deployment steps are in [RAILWAY_DEPLOYMENT.md](RAILWAY_DEPLOYMENT.md). The deployed site is the `web` service's public domain, shown in the Railway dashboard under **web → Settings → Networking**. The `api` service stays private.

**Status:** this refinement was **not** deployed or verified on Railway from this machine. After you push, check:

1. Both services build, and the `api` logs show `alembic upgrade head` reaching migration 0003.
2. `https://<your-web-domain>/api/health` returns `"status": "ok"` and `"database_ok": true`.
3. You can sign in, open a PDF and see its pages.

## 6. If something goes wrong on stage

| Symptom | Likely cause |
|---|---|
| "AI not configured" | Key missing, or `AI_CALLS_ENABLED=false`. Settings → Demo readiness says which. |
| "Today's AI request budget … has been used" | The LawLoop budget is used up. Raise it under Settings → AI usage. |
| "The AI service is rate limited" (429) | Google's per‑minute or per‑day limit. Wait a minute, or switch to the lighter model in the conversation. |
| PDF shows "scanned" banner | The PDF has no text layer. It can be viewed but not questioned; there is no OCR. |
| Page shows old data after code changes | Restart the API so new routes and migrations load. |
