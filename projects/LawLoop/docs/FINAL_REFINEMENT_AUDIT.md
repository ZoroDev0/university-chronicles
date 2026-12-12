# Final refinement audit

What the application looked like before the final refinement pass, and what each finding led to. The results are in [FINAL_REFINEMENT_REPORT.md](FINAL_REFINEMENT_REPORT.md).

## Inspected

Next.js 15 App Router frontend (`apps/web`), FastAPI backend (`apps/api`), SQLAlchemy models and Alembic migrations, Gemini client and RAG pipeline, document routes, dashboard analytics, navigation shell, settings, evaluation, review, clause and prompt pages, brand assets, tests and deployment docs.

## Findings

| Area | Finding before the pass | Severity | Action |
|---|---|---|---|
| Document viewer | Documents opened as extracted text; the original PDF was never rendered | High | Built a real PDF.js viewer (react-pdf) |
| PDF endpoint | `/documents/{id}/file` was always sent as an attachment, with no inline mode, cache or nosniff headers | Medium | Inline by default, `?download=1` for attachment; Range support confirmed |
| Citations | Clicking a citation scrolled the text view; it could not show the page in the original | High | Citations open the PDF at the page and highlight the quoted span |
| Dashboard | No record of Gemini usage; the Overview had no usage graph | High | `ai_usage_events` table, usage API and chart |
| Quota | Nothing stopped repeated calls; tests could reach Gemini if a key was present; reprocessing re-embedded every chunk | High | Daily budget, kill switch, test guard, embedding reuse |
| Evaluation | Runs started with one click and showed no cost estimate | Medium | Confirmation dialog with the estimated number of Gemini calls |
| Navigation | Flat list; advanced developer pages mixed with everyday ones | Medium | Primary / Secondary / Advanced groups, collapsible Advanced |
| Documents route | `/app/documents` redirected to Library, so there was no reading view | Medium | A Documents shelf with real first‑page covers |
| Clause Explorer | Plain table with no category filter and no link to the page | Medium | Category chips, search, document filter, "Open page" |
| Responsiveness | Horizontal overflow on Settings (long timezone option) and Prompts (long JSON) at 360px | Medium | Fixed and re‑measured |
| Branding | Default favicon, no Apple or manifest icons | Low | Original document‑and‑loop mark in every required size |
| Health | Health check did not test the database | Low | `database_ok` with `SELECT 1`; status ok or degraded |
| Upload shortcut | The Overview "Upload" action only opened the Library | Low | `?upload=1` opens the file picker directly |

## Preserved

Technology stack, cookie authentication, conversation isolation, audit logging, review workflow, the existing database and its data, Railway configuration and all existing modules. No module was deleted and the database was not reset.
