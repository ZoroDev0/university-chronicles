# Deploying to Railway

> This guide has not been run end-to-end against a live Railway project. Check every step in your own project.

## Services

| Service | Source | Config |
|---|---|---|
| `postgres` | Railway PostgreSQL template (pgvector is optional but recommended) | none |
| `api` | this repo | `infrastructure/railway.api.toml` → `infrastructure/Dockerfile.api` |
| `web` | this repo | `infrastructure/railway.web.toml` → `infrastructure/Dockerfile.web` |

In each service's settings, set the **Config-as-code path** to its toml file. Leave the root directory as the repo root, because the Dockerfiles copy from `apps/…`.

The browser only talks to `web`. `web` proxies `/api/*` to `api` over Railway's private network, so the session cookie is first-party. **Only `web` needs a public domain.**

## Volume

Attach a **Volume** to `api`, mounted at `/data`. Uploaded files are stored in `/data/storage` (`STORAGE_PATH`). Without a volume, uploads disappear on every redeploy.

## Variables

### `api`

| Variable | Value |
|---|---|
| `APP_ENV` | `production` |
| `SECRET_KEY` | 64+ random characters. Generate it locally (`python -c "import secrets; print(secrets.token_urlsafe(64))"`) and paste it only into Railway. The API refuses to start with a weak key. |
| `DATABASE_URL` | `${{postgres.DATABASE_URL}}` (`postgres://` URLs are normalised automatically) |
| `GEMINI_API_KEY` | your key, set as a Railway variable only |
| `GEMINI_MODEL` | `gemini-3.5-flash` (or another model you have access to) |
| `GEMINI_ALLOWED_MODELS` | optional, comma-separated |
| `AI_CALLS_ENABLED` | `true` (set `false` to block every live Gemini call) |
| `AI_DAILY_REQUEST_BUDGET` | for example `200`; `0` = no LawLoop limit. An admin can override it in Settings |
| `STORAGE_PATH` | `/data/storage` |
| `ALLOW_REGISTRATION` | `true` until you have created the admin account, then `false` |
| `CORS_ORIGINS` | the web URL (only matters for direct API clients) |

### `web`

| Variable | Value |
|---|---|
| `API_INTERNAL_URL` | `http://${{api.RAILWAY_PRIVATE_DOMAIN}}:${{api.PORT}}`. If `PORT` isn't set on `api`, set `PORT=8000` there. |

`API_INTERNAL_URL` is used **at build time** (Next.js bakes rewrite targets into the build), and Railway passes service variables to the Dockerfile `ARG`. If you change it, redeploy `web`. It is server-side only and never reaches the browser. Do **not** set any `NEXT_PUBLIC_*` variable to a secret.

## Migrations

`Dockerfile.api` runs `alembic upgrade head` before starting uvicorn on every deploy. Migrations 0002 and 0003 (AI usage events and settings) are idempotent and additive, so they are safe on databases created by older versions. A failed migration stops the deploy instead of starting a half-migrated API.

## First administrator

Either register the first account through the web UI (it becomes admin), or run this from the `api` service shell (Railway → service → ⋯ → Shell):

```sh
python -m app.cli create-admin --email you@example.com --name "Your Name"
```

Then set `ALLOW_REGISTRATION=false` if the workspace should be closed.

## Verify

1. Open `https://<web-domain>/api/health`. Expect `status: ok`, `database: postgresql`, `storage_writable: true`, `gemini_configured: true`.
2. Register or sign in, upload a document, attach it to a conversation and ask a question.
3. Check the `api` logs: they print startup warnings (for example a missing key) and never print secrets.

## Optional worker

`Dockerfile.worker` only recovers documents stuck in `uploaded`. Railway volumes cannot be shared between services, so the worker can't read the API's files. Leave it out unless your storage is shared.
