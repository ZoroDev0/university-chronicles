# Final refinement report

The findings that led to this work are in [FINAL_REFINEMENT_AUDIT.md](FINAL_REFINEMENT_AUDIT.md). How to present it is in [DEMO_GUIDE.md](DEMO_GUIDE.md), and contracts to use are in [DEMO_CONTRACTS.md](DEMO_CONTRACTS.md).

## 1. Bugs found and fixed

| Bug | Fix |
|---|---|
| PDF fit‑width wrong on mobile: the resize observer attached before the document mounted | Callback ref attaches the observer when the scroll container appears |
| Viewer toolbar overflowed at 390px | Download and fullscreen move to the page header below the `sm` breakpoint |
| "Internal Server Error" when creating a conversation while an evaluation (or any long answer) was running: the question row was written before the Gemini call, so SQLite's single write lock was held for 20–90 s per call and other writes timed out | The question is now written after the Gemini calls; document processing commits before embedding; SQLite uses WAL and a 30 s busy timeout. Regression test `test_other_requests_can_write_while_gemini_is_answering` fails on the old code and passes now |
| Gemini usage events were silently lost during answers (same lock: the usage logger uses its own connection) | Fixed by the same change. Usage made before the fix is not in the chart |
| Server errors showed the raw text "Internal Server Error" | A plain "The server ran into a problem…" message |
| PDF viewer crashed under `next dev` ("Object.defineProperty called on non-object"): pdf.js's pre-bundled build declares its own `__webpack_require__`/`__webpack_exports__`, which shadow webpack's in dev-mode eval (mozilla/pdf.js#20478, wontfix) | `scripts/pdfjs-rename-loader.cjs`, registered in `next.config.ts`, renames those two identifiers; verified in dev and in the production build |
| Citation highlight matched nothing: PDF text items are whole lines, quotes are fragments | `citedSpan` highlights the longest run of at least 4 consecutive quoted words in each line |
| Overview crashed when the API omitted `recent_reviews` | Defensive defaults on the client; API returns the field |
| Settings select overflowed at 360px (long timezone option) | `min-w-0` and `max-w-full` on `Select`, grid children `min-w-0` |
| Prompt Workspace JSON blocks overflowed at 360px | `overflow-wrap: anywhere` on `pre` blocks |
| "1 pages" / "1 questions" plurals | Fixed everywhere |
| Raw audit action names (`qa_executed`) on the Overview | Readable labels |
| Documents list linked to a dead chat URL | Links to `/app/chat?attach=` |
| Reprocessing a document re‑embedded every chunk | Vectors reused for unchanged chunk text |

## 2. PDF viewer

`components/documents/PdfViewer.tsx`, built on react-pdf 10.5 and pdfjs-dist 5.4 with a local worker, standard fonts and CMaps (no CDN).

- Renders the original PDF with a selectable text layer, using virtualised pages so large documents stay fast.
- Thumbnails, previous/next, page input "X / N", zoom with percentage, fit width, fit page, fullscreen, download.
- Full‑text search panel; Ctrl+F, Ctrl +/‑ shortcuts.
- `?page=N&quote=…` opens a page and highlights the cited text; internal PDF links navigate.
- Password‑protected PDFs show a password form; scanned PDFs show a banner saying the text cannot be questioned; load errors offer a download.
- Layout: viewer in the centre, a pages/search rail on the left, and a details panel on the right (clauses on this page, evidence, extracted text, processing). Below 1280px the details panel is an overlay. Non‑PDF documents use a labelled extracted‑text reader.
- Endpoint: `GET /api/documents/{id}/file` requires a session and document ownership (others get 404), returns `application/pdf` inline, supports HTTP Range (206), sets `Cache-Control: private` and `X-Content-Type-Options: nosniff`, and never exposes a storage path.

## 3. Dashboard (Overview)

- Four counts from the database: Total documents, Conversations, Verified answers, Pending reviews.
- One Gemini usage chart: requests or tokens per day (input, output, total), 7 or 30 days, by model, with failures and 429s, plus a table view.
- **Observed usage** comes from `ai_usage_events` (one row per request, tokens from Gemini's `usage_metadata`). **Configured budget** is LawLoop's own limit, drawn as a dashed line. **Provider limits and remaining quota** are not available from Google's API, so the chart says so and links to AI Studio. Nothing is estimated or invented.
- Quick actions: New conversation, Upload document, Open Library, Run evaluation.
- Recent conversations, recent uploads, reviews (pending and decided) and processing failures.

## 4. Navigation

- **Primary:** Overview, AI Assistant, Library, Documents.
- **Secondary:** Clause Explorer, Review Centre, Audit Logs.
- **Advanced** (collapsible, remembered, opens automatically when active): Evaluation Lab, Prompt Workspace, Analytics.
- **Settings:** profile, appearance, AI configuration, AI usage and budget, demo readiness, storage.

Every item has a tooltip. Chat and the document reader use the full width.

## 5. UI and UX

- Clause Explorer: 10 category chips, debounced search, document filter. Each row shows category, clause id, page, heading, excerpt, document, confidence and method, and opens the exact PDF page.
- Review Centre: pending items first; approve, correct, reject and escalate with comments; the original answer is stored separately from the correction.
- Evaluation Lab: explains each metric, never runs on load, and asks for confirmation showing the estimated Gemini calls.
- Prompt Workspace is grouped under Advanced as a developer tool.
- Consistent display typography, ruled lists instead of cards, neutral focus rings, ember accent, a 16px composer font on mobile (avoids iOS zoom), thin scrollbars.
- Responsive check: every app route was measured at 360, 768 and 1024px with no console errors; the only overflows (Settings, Prompts) were fixed and re‑measured at 360 and 390px. The viewer was also checked at 390px and on desktop. 1280 and 1440px were checked visually on the main pages, not measured route by route.

## 6. Brand assets

An original mark: a cream document sheet with a folded corner, interlocked with an ember loop, on a dark tile. It appears in the sidebar, sign‑in pages and every icon: `app/favicon.ico` (16/32/48), `app/icon.svg`, `app/apple-icon.png` (180), `public/favicon.svg`, `public/icon-192.png`, `public/icon-512.png`, `public/icon-maskable-512.png`, and `app/manifest.ts`.

## 7. Gemini quota protection

- `AI_CALLS_ENABLED=false` blocks every live request even when a key is set.
- Daily request budget (`AI_DAILY_REQUEST_BUDGET`, or an admin override in Settings) is checked **before** each request, including retries and every embedding batch.
- In tests (`APP_ENV=test`), live calls raise unless `LAWLOOP_ALLOW_LIVE_AI_IN_TESTS=true`. The test suite made zero live calls.
- Embeddings for unchanged chunks are reused on reprocessing.
- Rate‑limit (429) and authentication errors stop immediately with a plain message, without hammering retries.
- `python -m app.cli ai-smoke --yes` is the only manual live check: exactly one request, and it refuses to run without `--yes`.
- No page load calls Gemini. The Gemini key was not modified or printed.

**Quota spent during this work:** while verifying uploads against a temporary database, before the kill switch existed, the local test server used the configured key for a few embedding requests (roughly 1–3) and one grounded question. All later checks ran with `AI_CALLS_ENABLED=false`.

## 8. Tests (run on 2026‑12‑10)

| Suite | Result |
|---|---|
| Backend `pytest` | **54 passed** (40 existing + 14 new in `tests/test_refinement.py`) |
| Frontend Jest | **24 passed** (includes `__tests__/refinement.test.tsx`) |
| TypeScript `tsc --noEmit` | clean |
| `next build` | succeeds |

New backend tests cover inline PDF streaming, Range (206), download disposition, 401 without a session, 404 for another user's document, the test‑mode live‑call block, usage token recording, the budget blocking the second request, the kill switch, the honest quota summary, admin‑only budget changes, overview metrics, evaluation pages not creating usage, and embedding reuse. Frontend tests cover citation highlighting, HTML escaping, the usage chart with and without data (no fabricated quota), the evaluation page not posting on load, and the presence of the favicon and manifest icons.

## 9. Limitations

- No OCR: scanned PDFs can be viewed but not questioned.
- Citation highlighting matches text, so heavily hyphenated or multi‑column layouts may highlight partially or not at all; the page still opens.
- Remaining Gemini quota cannot be read from Google's API; only observed usage and LawLoop's budget are shown.
- ESLint is not configured in the project; TypeScript and tests are the static checks.
- Usage events start from migration 0003; earlier requests are not in the chart.

## 10. Railway

Configuration is unchanged except for two optional variables (`AI_CALLS_ENABLED`, `AI_DAILY_REQUEST_BUDGET`) documented in [RAILWAY_DEPLOYMENT.md](RAILWAY_DEPLOYMENT.md). Migration 0003 runs automatically through `alembic upgrade head`.

**Deployment status: not verified.** Nothing was pushed or deployed from this machine. Verification steps are in [DEMO_GUIDE.md](DEMO_GUIDE.md#5-the-deployed-version-railway).

## 11. Running it

Locally: start the API with `python -m uvicorn app.main:app --port 8000` in `apps/api` and the web app with `pnpm dev` in `apps/web`, then open http://localhost:3000. Full steps are in [LOCAL_SETUP.md](LOCAL_SETUP.md). The deployed site is the Railway `web` service's public domain.
