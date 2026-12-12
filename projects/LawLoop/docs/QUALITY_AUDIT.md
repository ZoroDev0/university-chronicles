# LawLoop — Quality Audit

Audit date: 2026-12-09. Scope: the whole repository (`apps/api`, `apps/web`, `infrastructure`, `docs`).
Method: read the code, re-ran every test suite from scratch (earlier reports were not trusted), ran a production build, and ran a live smoke test through the Next.js proxy against a fresh database.

Severity: **Critical** = security or data integrity · **High** = core feature broken or missing · **Medium** = incorrect behaviour with a workaround · **Low** = polish.

## 1. Defects found and fixed

| # | Severity | Area | Defect | Fix |
|---|---|---|---|---|
| 1 | Critical | Auth | The registration form let anyone choose `role: admin`, and the API honoured it. | The API ignores any role in the payload. The first account ever becomes admin and later ones become analyst. Roles change only through `python -m app.cli set-role`. |
| 2 | Critical | Auth | The session JWT was kept in `localStorage`, where any injected script can read it. | HTTP-only `lawloop_session` cookie: SameSite=Lax, Secure in production. Bearer tokens are still accepted for API clients. |
| 3 | Critical | Data | Upload wrote the audit row before the document row was flushed. That breaks the foreign key on PostgreSQL (SQLite had foreign keys off, so tests missed it). | `db.flush()` before auditing. SQLite now runs with `PRAGMA foreign_keys=ON`, so tests catch this class of bug. |
| 4 | Critical | Access control | Reviews, audit logs and analytics were visible to every authenticated user, and any user could create prompt versions. | Analysts see only their own data, reviewers and admins decide reviews, and only admins create or activate prompt versions. Covered by `test_auth_and_scoping.py`. |
| 5 | High | Chat | There were no conversations: one global Q&A history per user, and retrieval always ran over a single document. | Added `Conversation`, `Message` and `ConversationAttachment` models (migration 0002), isolated per-conversation history, and multi-document retrieval scoped to the conversation's attachments. Library-wide search is opt-in. |
| 6 | High | Gemini | Errors were not classified: rate limits, timeouts, bad keys and a missing key all looked the same, and auth failures were retried. | Typed errors (429, 504, 503 not configured, 502), no retry on auth errors, and a configurable timeout. A failed turn stores no assistant message, and the user message is marked failed so it can be retried. |
| 7 | High | Uploads | Only PDF was supported, and the file type was trusted from the browser's MIME header. | PDF, DOCX, TXT, MD and CSV are detected from the extension plus the file's bytes. DOCX is parsed with the standard library (`python-docx`/`lxml` were blocked by Windows Application Control on the dev machine). Size is enforced while streaming, and duplicates are detected by owner + SHA-256. |
| 8 | High | Deploy | `Dockerfile.web` had an invalid `COPY … 2>/dev/null \|\| true` line, so the image could not build. The web app needed a public `NEXT_PUBLIC_API_URL` and cross-site cookies. | Next.js proxies `/api/*` to `API_INTERNAL_URL`, a server-side value set at build time, so cookies are first-party and no CORS is needed. The Dockerfile was fixed. |
| 9 | High | Config | A blank `KEY=` in `.env` (for example `COOKIE_SECURE=`) crashed startup with a pydantic validation error. | `env_ignore_empty=True`: blank means default. |
| 10 | High | Prompt safety | Document text could contain closing trust-boundary tags and escape the untrusted-data block. The safety policy depended on the active prompt version. | Tags are neutralised inside excerpts, and a non-overridable policy is always appended to the system prompt. |
| 11 | Medium | Settings | The settings page called `/health`, which the proxy does not forward. | It now calls `/api/health` (both paths are served). |
| 12 | Medium | Routing | Redirects for the old `/app/documents` and `/app/assistant` were implemented as `redirect()` inside statically prerendered pages, so they returned 200 instead of redirecting. | Moved to `redirects()` in `next.config.ts`, now verified as 307. |
| 13 | Medium | Migrations | Schema changes required manual `create_all`, with no upgrade path for existing databases. | Idempotent Alembic 0002. The API applies `upgrade head` on startup unless `LAWLOOP_AUTO_MIGRATE=false`. |
| 14 | Medium | Rate limit | Behind a proxy every user shares one IP, so one user could exhaust everyone's limit. | Keyed by a hash of the session token, falling back to the forwarded IP. Health checks are exempt. |
| 15 | Low | UI | Corner radii were inconsistent (2px, 3px and 4px used ad hoc). There was no dark theme and fake-looking dashboard copy. | Radius ladder sm 4 / md 6 / lg 10 / xl 14. Light and dark token sets designed separately, with no theme flash. The Overview shows only live counts. |

## 2. Verification (results of this audit's own runs)

| Check | Command | Result |
|---|---|---|
| Backend tests | `python -m pytest -q` (apps/api) | **36 passed** |
| Frontend unit tests | `pnpm test` (apps/web) | **16 passed** (2 suites) |
| Type check | `pnpm typecheck` | **0 errors** |
| Production build | `pnpm build` | **Succeeded** (17 pages after the legacy routes moved to config redirects) |
| Fresh-DB migrations | `python -m app.cli check` | 0001 → 0002 applied cleanly on a new SQLite database |
| Live smoke (Next proxy → API) | curl, see below | All assertions held |

Live smoke checks, run through `next start` with requests proxied to `uvicorn`:
- `/api/health` returned 200 with `gemini_configured: false`.
- An anonymous request to `/api/auth/me` returned 401.
- A weak password was rejected with 422.
- Registration returned 201, set an HttpOnly cookie, and ignored the submitted `role: admin` (the first user became admin by rule).
- A TXT upload processed, and uploading it again returned `is_duplicate: true`.
- Sending a chat message without a key returned 503 `not_configured` with the user message id, so it can be retried. No fake answer was produced.
- Logout returned 204, and `/me` afterwards returned 401.
- The smoke database and its upload were deleted afterwards.

## 3. Known gaps (not fixed, stated plainly)

- **No ESLint configuration.** The repo never had one: `next lint` stops at an interactive setup prompt. Type checking is enforced, but lint is not. Nothing was disabled.
- **No true token streaming.** Answers are validated as a whole before display, which is required for evidence checks. The client then reveals them progressively.
- **No OCR.** Scanned PDFs without a text layer are rejected with a clear message.
- **Worker:** on Railway, volumes are per-service, so the optional worker cannot read the API's uploaded files. Processing therefore runs inline in the API, and the worker only recovers stuck jobs when it shares storage.
- **No password-reset email.** Resets go through `python -m app.cli reset-password`.
- **Not deployed.** The Railway configuration was written, but no deployment was performed or verified.
- **Build warning on Windows:** "modules that differ only in casing" comes from the shell reporting `d:` vs `D:`. It is an environment artefact and does not happen in Linux builds.
