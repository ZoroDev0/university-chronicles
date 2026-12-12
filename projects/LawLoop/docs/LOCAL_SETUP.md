# Local setup (Windows PowerShell)

You need **Python 3.11+**, **Node.js 22+** with **pnpm** (`corepack enable`), and optionally **Docker Desktop** if you want PostgreSQL.

## 1. Configuration

From the repository root:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }   # never overwrites an existing .env
```

Open `.env` and set:

- `SECRET_KEY`: generate one with the command below and paste the output into `.env`. Don't paste it anywhere else.
  ```powershell
  python -c "import secrets; print(secrets.token_urlsafe(64))"
  ```
- `GEMINI_API_KEY`: your own key from Google AI Studio. Leave it **empty** if you don't have one yet. Uploads, extraction, the clause index and search still work, and questions return a clear "not configured" message.
- `DATABASE_URL`: leave it empty to use a local SQLite file, or point it at PostgreSQL (step 2b).

`.env` is ignored by git. Never commit it, and never put the Gemini key in a `NEXT_PUBLIC_*` variable.

## 2. Database

**a) SQLite (quickest).** Leave `DATABASE_URL` empty. The file `apps/api/lawloop_local.db` is created when the API first starts.

**b) PostgreSQL with pgvector (closest to production).**

```powershell
docker compose up -d postgres
```

Then set this in `.env`:

```
DATABASE_URL=postgresql+psycopg://lawloop:lawloop_dev_password@localhost:5432/lawloop
```

That password belongs only to the local Docker container. Never use it anywhere else.

## 3. API

```powershell
cd apps\api
python -m venv .venv
.\.venv\Scripts\Activate.ps1          # if blocked: Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
python -m pip install -r requirements.txt
python -m alembic upgrade head         # the API also does this on startup
python -m app.cli check                # prints config and DB status, never secrets
python -m uvicorn app.main:app --reload --port 8000
```

API docs are at http://localhost:8000/docs (disabled when `APP_ENV=production`).

## 4. Web

In a second terminal:

```powershell
cd apps\web
pnpm install
pnpm dev
```

Open http://localhost:3000. The browser talks only to Next.js, which proxies `/api/*` to `API_INTERNAL_URL` (default `http://localhost:8000`).

## 5. First administrator

There are no demo accounts. Choose one of these:

- **In the browser:** the first account registered at `/register` becomes the administrator.
- **From the command line**, which prompts for the password without echoing it:
  ```powershell
  cd apps\api
  python -m app.cli create-admin --email you@example.com --name "Your Name"
  ```

Other commands: `python -m app.cli reset-password --email …`, `python -m app.cli set-role --email … --role reviewer`.
To close self-registration after setup, set `ALLOW_REGISTRATION=false`.

## 6. Gemini quota protection

- `AI_CALLS_ENABLED=false` blocks every live Gemini request, even when a key is set. Upload, PDF viewing, extraction and keyword search still work.
- `AI_DAILY_REQUEST_BUDGET` sets a daily request ceiling that LawLoop enforces before each call. `0` means no LawLoop limit. Administrators can override it under **Settings → AI usage**.
- Every Gemini request is recorded in `ai_usage_events` and appears in the Overview chart. Opening a page never calls Gemini.
- The test suite never calls Gemini: with `APP_ENV=test` live calls raise unless `LAWLOOP_ALLOW_LIVE_AI_IN_TESTS=true`.
- `python -m app.cli ai-smoke --yes` sends exactly one request, to confirm that the key works.

## 7. Tests

```powershell
cd apps\api; python -m pytest -q
cd ..\web;  pnpm typecheck; pnpm test; pnpm build
```

## Troubleshooting

| Symptom | Cause |
|---|---|
| "AI answers are unavailable: GEMINI_API_KEY is not configured" | The key is empty. Add it to `.env` and restart the API. |
| `/api/...` requests fail with 500 or ECONNREFUSED in the web terminal | The API isn't running on `API_INTERNAL_URL`. |
| Upload rejected as "scanned" | The PDF has no text layer. OCR is not supported. |
| "An Application Control policy has blocked this file" (pip.exe, uvicorn.exe, alembic.exe) | Windows Smart App Control blocks the venv's unsigned launchers. Always run tools through Python: `python -m pip …`, `python -m uvicorn …`, `python -m alembic …`. |
| `Activate.ps1 cannot be loaded` | Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`. |
