# Local Setup & Execution Guide

## 1. Prerequisites
- **Java:** JDK 21+ (verified with OpenJDK `21.0.12.1`)
- **Maven:** Not required globally — use the bundled Maven Wrapper (`backend/mvnw` or `backend/mvnw.cmd`)
- **PostgreSQL 16** (either via Docker Desktop, local PostgreSQL installation, or Railway PostgreSQL URL)
- **Python 3.11+** (optional, for `datasets/tools/inspect_dataset.py` and Phase 2 fixture tools)

---

## 2. Running Automated Tests (Zero Manual DB Setup Needed)

From the repository root:

```powershell
cd backend
.\mvnw.cmd test
```

What runs automatically:
1. **`graph-core` (22 tests):** Exhaustive DFS, BFS, DSU, Baseline, Phase 2 CSV fixtures, canonical incremental demo, 100k-vertex graph, and 50 randomized property tests.
2. **`api-server` (13 executed tests + 7 Docker Testcontainers mirror tests):**
   - `StreamingTabularReaderTest` (3 unit tests)
   - `ApiControllersValidationWebMvcTest` (3 MockMvc + Mockito tests)
   - `EmbeddedPostgresPersistenceIntegrationTest` & `EmbeddedPostgresPhase4ApiIntegrationTest` (7 end-to-end tests running against a **real PostgreSQL 16 binary**, applying Flyway `V1` & `V2` and Hibernate `ddl-auto: validate`)
   - `PersistenceFoundationIntegrationTest` & `TestcontainersPhase4ApiIntegrationTest` (automatically execute against `postgres:16-alpine` whenever Docker Desktop is running; gracefully skip when Docker is stopped).

To run **only** Docker Testcontainers tests after starting Docker Desktop:
```powershell
cd backend
.\mvnw.cmd -pl api-server test -Dtest=PersistenceFoundationIntegrationTest,TestcontainersPhase4ApiIntegrationTest
```

---

## 3. Packaging All Modules (Including JMH Uber-JAR)

```powershell
cd backend
.\mvnw.cmd package -DskipTests
```

Artifacts produced:
- `backend/graph-core/target/graph-core-0.1.0-SNAPSHOT.jar`
- `backend/api-server/target/api-server-0.1.0-SNAPSHOT.jar`
- `backend/benchmarks-jmh/target/benchmarks.jar` (inspect with `java -jar backend/benchmarks-jmh/target/benchmarks.jar -l`)

---

## 4. Running the Spring Boot API Locally

Configure PostgreSQL 16 connection environment variables and start `api-server`:

```powershell
$env:SPRING_DATASOURCE_URL="jdbc:postgresql://localhost:5432/fraud_ring"
$env:SPRING_DATASOURCE_USERNAME="postgres"
$env:SPRING_DATASOURCE_PASSWORD="your_local_password"
$env:FRAUDRING_ENV_TARGET="LOCAL"
$env:FRAUDRING_CORS_ORIGINS="http://localhost:4200"

cd backend
.\mvnw.cmd -pl api-server spring-boot:run
```

Verify health & environment:
- `GET http://localhost:8080/actuator/health`
- `GET http://localhost:8080/api/v1/system/environment`

---

## 5. Key Environment Variables Reference

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `PORT` | `8080` | HTTP server port |
| `SPRING_DATASOURCE_URL` | *(required at runtime)* | PostgreSQL 16 JDBC URL |
| `SPRING_DATASOURCE_USERNAME` | *(required at runtime)* | PostgreSQL username |
| `SPRING_DATASOURCE_PASSWORD` | *(required at runtime)* | PostgreSQL password |
| `FRAUDRING_ENV_TARGET` | `LOCAL` | Environment tag recorded in benchmark metadata (`LOCAL` vs `RAILWAY`) |
| `FRAUDRING_CORS_ORIGINS` | `http://localhost:4200,http://127.0.0.1:4200` | Comma-separated allowed frontend origins |
| `FRAUDRING_STAGING_DIR` | `${java.io.tmpdir}/fraud-ring-staging` | Ephemeral upload staging directory |
| `FRAUDRING_MAX_UPLOAD_SIZE` | `100MB` | Max multipart file size |
| `FRAUDRING_BENCHMARK_QUEUE_CAPACITY` | `4` | Max queued async benchmarks before returning HTTP 429 |
