# Railway Deployment Guide — FRAUD / RING

This repository is structured for **3 separate Railway services** inside one Railway project:
1. **PostgreSQL 16** (Railway managed database plugin)
2. **Backend (`api-server`)** — Root Directory: `projects/Fraud-Ring/backend`
3. **Frontend (`fraud-ring-web`)** — Root Directory: `projects/Fraud-Ring/frontend`

---

## 1. Provision PostgreSQL on Railway

1. Create a new Railway project and click **+ New -> Database -> Add PostgreSQL**.
2. Railway automatically provides `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`, and `DATABASE_URL`.
3. Flyway migrations (`V1__initial_schema.sql`, `V2__experiment_mutation_guard.sql`) run automatically when the Spring Boot backend starts (`spring.jpa.hibernate.ddl-auto=validate`).

---

## 2. Deploy the Backend Service (`projects/Fraud-Ring/backend`)

1. Click **+ New -> GitHub Repo** and select `ZoroDev0/university-chronicles`.
2. In **Settings -> Source**, set **Root Directory** to:
   ```text
   projects/Fraud-Ring/backend
   ```
3. Railway automatically detects `backend/railway.toml` and `backend/Dockerfile` (Java 21 multi-stage Maven build).
4. In **Variables**, add:
   ```env
   PGHOST=${{Postgres.PGHOST}}
   PGPORT=${{Postgres.PGPORT}}
   PGDATABASE=${{Postgres.PGDATABASE}}
   PGUSER=${{Postgres.PGUSER}}
   PGPASSWORD=${{Postgres.PGPASSWORD}}
   FRAUDRING_ENV_TARGET=RAILWAY
   FRAUDRING_CORS_ORIGINS=https://<your-frontend-domain>.up.railway.app
   FRAUDRING_MAX_UPLOAD_SIZE=100MB
   FRAUDRING_MAX_REQUEST_SIZE=105MB
   ```
5. Health check is preconfigured at `/actuator/health` (returns `{"status":"UP","components":{"db":{"status":"UP"},...}}`).
6. Keep the backend on Railway **Private Networking** (or optionally generate a public domain for direct API inspection). Note its internal hostname, e.g., `http://backend.railway.internal:8080`.

---

## 3. Deploy the Frontend Service (`projects/Fraud-Ring/frontend`)

1. Click **+ New -> GitHub Repo** and select `ZoroDev0/university-chronicles`.
2. In **Settings -> Source**, set **Root Directory** to:
   ```text
   projects/Fraud-Ring/frontend
   ```
3. Railway automatically detects `frontend/railway.toml` and `frontend/Dockerfile` (Node 22 Angular 21 build + Nginx 1.27 reverse proxy).
4. In **Variables**, set `BACKEND_URL` to your Railway backend's private (recommended) or public URL:
   ```env
   BACKEND_URL=http://${{backend.RAILWAY_PRIVATE_DOMAIN}}:${{backend.PORT}}
   ```
   *(If using the backend's public URL instead, set `BACKEND_URL=https://<your-backend-domain>.up.railway.app`.)*
5. Generate a public domain under **Settings -> Networking -> Generate Domain**.
6. Because Nginx reverse-proxies `/api/` and `/actuator/` directly to `BACKEND_URL`, the Angular SPA serves from a single origin with zero CORS friction.

---

## 4. Production Hardening & Operational Notes

- **Secrets:** Never commit database credentials or `.env` files to Git; manage all secrets in Railway Variables.
- **Restart-Safe Benchmarks:** `BenchmarkStartupReconciler` automatically marks any `RUNNING`/`QUEUED` benchmark jobs as `INTERRUPTED` on restart so dataset mutation locks are never orphaned.
- **Database Backups:** Enable Railway PostgreSQL scheduled backups or export periodic logical snapshots with `pg_dump --format=custom`.
- **Environment Separation:** Benchmark records automatically tag `environmentTarget = "RAILWAY"` so Railway cloud measurements are never silently mixed with `LOCAL` hardware measurements.
