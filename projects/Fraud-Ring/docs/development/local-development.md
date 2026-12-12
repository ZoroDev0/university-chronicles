# Local development

How to run FRAUD / RING (Spring Boot API, PostgreSQL 16, Angular workstation) on one machine and how to run each test suite.

Windows PowerShell is the primary shell; macOS/Linux equivalents follow each block. A **Verified** note says the command was run on Windows 11 (JDK 21.0.12.1, Node 24.19.0, npm 11.17.0, Maven Wrapper 3.9.9) on 2026-12-12. Commands without that note follow the same pattern but were not run in that check.

> `docs/LOCAL_SETUP.md` is the earlier Phase 1–4 guide. Where the two differ, this file is current. In particular, the datasource variables now have local defaults (see §2).

---

## 1. Prerequisites

| Tool | Version used | Notes |
| --- | --- | --- |
| JDK | 21 (21.0.12.1 verified) | `java -version` |
| Maven | not needed globally | use `backend\mvnw.cmd` / `backend/mvnw` (wrapper pins 3.9.9) |
| Node.js | 24.x (24.19.0 verified) | `node -v` |
| npm | 11.x (11.17.0 verified) | `npm -v` |
| PostgreSQL | 16 | Local install, Docker, or any reachable instance |
| Google Chrome | current stable | Only for the Playwright E2E suite (it runs the installed Chrome via `channel: 'chrome'`) |
| Docker Desktop | optional | Only needed for the two Testcontainers test classes; they are skipped without Docker |

---

## 2. Environment variables

All variables are optional; the defaults below come from `backend/api-server/src/main/resources/application.yml`. Never commit real credentials. Set them in your shell session or in your IDE run configuration.

| Variable | Default | Purpose |
| --- | --- | --- |
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://localhost:5432/fraud_ring` | JDBC URL of the PostgreSQL 16 database. Flyway migrates it on start-up. |
| `SPRING_DATASOURCE_USERNAME` | `postgres` | Database user |
| `SPRING_DATASOURCE_PASSWORD` | `postgres` | Database password. Set your own; this is a local-only default. |
| `PORT` | `8080` | HTTP port of the API |
| `FRAUDRING_ENV_TARGET` | `LOCAL` | Free-text environment tag written into benchmark metadata (filterable in Analytics) |
| `FRAUDRING_CORS_ORIGINS` | `http://localhost:4200,http://127.0.0.1:4200` | Comma-separated browser origins allowed for `/api/**` **and** `/actuator/**` |
| `FRAUDRING_STAGING_DIR` | `${java.io.tmpdir}/fraud-ring-staging` | Where uploaded files are staged before commit |
| `FRAUDRING_MAX_UPLOAD_SIZE` | `100MB` | Max multipart file size (the import wizard enforces the same 100 MB limit client-side) |
| `FRAUDRING_MAX_REQUEST_SIZE` | `105MB` | Max multipart request size |
| `FRAUDRING_BENCHMARK_QUEUE_CAPACITY` | `4` | Queued benchmarks allowed before `POST /api/v1/benchmarks` returns HTTP 429 |

The frontend has no environment variables at runtime. It calls the relative paths `/api/v1/...` and `/actuator/...`; see §4.

---

## 3. Database

Create an empty database. Flyway (`V1`, `V2`) creates the schema on first start.

```powershell
# PowerShell, using psql from a local PostgreSQL 16 install
psql -U postgres -h localhost -p 5432 -c "CREATE DATABASE fraud_ring;"
```

```bash
# macOS / Linux
psql -U postgres -h localhost -p 5432 -c "CREATE DATABASE fraud_ring;"
```

Or with Docker (any OS):

```bash
docker run --name fraud-ring-pg -e POSTGRES_PASSWORD=<choose-a-password> -e POSTGRES_DB=fraud_ring -p 5432:5432 -d postgres:16-alpine
```

---

## 4. Start the stack (three terminals)

### Terminal 1: API (Spring Boot, port 8080)

Build once, then run the packaged jar. The module path is `backend/api-server`, and the jar is `api-server/target/api-server-0.1.0-SNAPSHOT.jar`.

```powershell
cd backend
.\mvnw.cmd -B package -DskipTests

$env:SPRING_DATASOURCE_URL      = "jdbc:postgresql://localhost:5432/fraud_ring"
$env:SPRING_DATASOURCE_USERNAME = "postgres"
$env:SPRING_DATASOURCE_PASSWORD = "<your-local-password>"
java -jar api-server\target\api-server-0.1.0-SNAPSHOT.jar
```

**Verified:** this exact sequence, pointed at a local PostgreSQL 16.0 on port 5433 with `$env:PORT = "8081"`, reached `GET /actuator/health` → `UP` (components `db, diskSpace, ping, ssl`) and returned `GET /api/v1/system/environment`.

```bash
# macOS / Linux
cd backend
./mvnw -B package -DskipTests
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/fraud_ring \
SPRING_DATASOURCE_USERNAME=postgres \
SPRING_DATASOURCE_PASSWORD='<your-local-password>' \
java -jar api-server/target/api-server-0.1.0-SNAPSHOT.jar
```

Alternative without packaging (not verified in this check): `.\mvnw.cmd -pl api-server spring-boot:run`.

Check that it is up:

```powershell
Invoke-RestMethod http://localhost:8080/actuator/health
Invoke-RestMethod http://localhost:8080/api/v1/system/environment
```

### Terminal 2: Workstation (Angular dev server, port 4200)

```powershell
cd frontend
npm ci
npm start          # = ng serve --proxy-config proxy.conf.json
```

**Verified** (`ng serve --proxy-config proxy.conf.json --port 4200`). Open <http://localhost:4200>. The landing page is at `/`; the workstation is at `/app/overview`.

`frontend/proxy.conf.json` forwards `/api` and `/actuator` to `http://localhost:8080`. The browser therefore talks only to port 4200. The proxy still forwards the browser's `Origin` header, so **the origin you open the UI on must be listed in `FRAUDRING_CORS_ORIGINS`**. If it is not, the API answers POST/PATCH/DELETE with **403**. This was observed when the UI was served on port 4300. Example for a second port:

```powershell
$env:FRAUDRING_CORS_ORIGINS = "http://localhost:4200,http://127.0.0.1:4200,http://localhost:4300"
```

If you deploy the UI separately from the API, serve it behind a reverse proxy with the same `/api` and `/actuator` routes. Alternatively, list its origin in `FRAUDRING_CORS_ORIGINS`.

### Terminal 3: Production build of the UI (optional)

```powershell
cd frontend
npx ng serve --configuration production --proxy-config proxy.conf.json --port 4300 --no-watch --no-live-reload
```

**Verified.** This is how the E2E suite was run (port 4300; remember the CORS note above). `npm run build` writes the static bundle to `frontend/dist/fraud-ring-web/browser`.

---

## 5. Quality gates

### Frontend (`frontend/`)

| Command | What it runs | Status on 2026-12-12 |
| --- | --- | --- |
| `npm run typecheck` | `tsc --noEmit -p tsconfig.app.json` | Verified, passes |
| `npm run lint` | `eslint src` | Verified, 0 problems |
| `npm test` | `ng test --watch=false` (Vitest), 9 files / 55 tests | Verified, all pass |
| `npm run build` | production build | Verified, passes |
| `npm run e2e` | Playwright: journeys + responsive sweep | Verified, 26/26 pass (needs the running stack) |
| `npm run e2e:journeys` | `e2e/workstation.spec.ts` only (18 journeys) | Verified |
| `npm run e2e:responsive` | `e2e/responsive.spec.ts` only (8 widths × 15 routes) | Verified |

The E2E suite needs a running API and database, plus a UI on `E2E_BASE_URL` (default `http://localhost:4200`). It creates its own uniquely named datasets and deletes them in journey 18. It needs no external credentials or restricted datasets. The CSV fixture comes from `datasets/samples/`.

```powershell
cd frontend
$env:E2E_BASE_URL = "http://localhost:4300"   # omit to use the dev server on 4200
npm run e2e
npx playwright show-report e2e-results\report
```

```bash
cd frontend
E2E_BASE_URL=http://localhost:4300 npm run e2e
```

Set `E2E_CHANNEL` to change the browser channel (default `chrome`). To use Playwright's bundled Chromium instead, run `npx playwright install chromium` and set `E2E_CHANNEL=chromium`. Screenshots from the responsive sweep go to `frontend/e2e-results/screens/<width>/<route>.png`. `e2e-results/` is git-ignored.

### Backend (`backend/`)

```powershell
cd backend
.\mvnw.cmd -B verify
```

```bash
cd backend && ./mvnw -B verify
```

**Verified** (BUILD SUCCESS): graph-core 22 tests passed; api-server 22 tests, of which 15 passed and 7 were skipped. The 7 skipped tests are the Testcontainers classes `PersistenceFoundationIntegrationTest` and `TestcontainersPhase4ApiIntegrationTest`, which need Docker. The embedded-PostgreSQL integration tests run without Docker. With Docker Desktop running:

```powershell
.\mvnw.cmd -pl api-server test "-Dtest=PersistenceFoundationIntegrationTest,TestcontainersPhase4ApiIntegrationTest"
```

---

## 6. Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| Sidebar shows "API offline" | API not running, or the proxy target is not `localhost:8080` | Start the API; check `proxy.conf.json` |
| 403 on create/edit/delete, GETs fine | UI origin not in `FRAUDRING_CORS_ORIGINS` | Add the exact origin (scheme + host + port) |
| 429 when queuing a benchmark | Queue full (`FRAUDRING_BENCHMARK_QUEUE_CAPACITY`) | Wait for running jobs; the UI shows the server's problem detail |
| "Port 4200 is already in use" | A previous `ng serve` is still running | Stop that process (`Get-NetTCPConnection -LocalPort 4200`) |
| Step trace checkbox disabled | Dataset has more than 100 vertices | Server limit: traces are recorded only for \|V\| ≤ 100 |
| Upload rejected client-side | File over 100 MB | Raise `FRAUDRING_MAX_UPLOAD_SIZE` and `MAX_FILE_BYTES` in `imports.component.ts` together |
