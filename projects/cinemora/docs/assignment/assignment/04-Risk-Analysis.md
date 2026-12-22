# Risk Analysis & Management Plan (RMMM)
## CINEMORA — Intelligent Movie Streaming & Discovery Platform

**Framework:** SEI / IEEE Risk Management & RMMM (Risk Mitigation, Monitoring, and Management)  
**Scope:** Technical, AI/RAG, Security, Media/Streaming, Data, Performance, and Operational Risks

---

## 1. Risk Scoring Methodology

Each identified risk is evaluated on a **1–5 scale** for **Probability ($P$)** and **Impact ($I$)**, producing a **Risk Exposure Score ($R = P \times I$)**:

| Score Range | Risk Level | Action Required |
|---|---|---|
| **15 – 25** | **Critical / High** | Mandatory proactive mitigation + continuous monitoring |
| **8 – 14** | **Medium** | Planned mitigation + periodic review |
| **1 – 7** | **Low** | Monitor and handle reactively if triggered |

---

## 2. Comprehensive Risk Register (15 Project-Specific Risks)

| ID | Category | Risk Description | Prob (1–5) | Impact (1–5) | Score ($P \times I$) | Severity | Current Status in CINEMORA |
|---|---|---|---:|---:|---:|---|---|
| **R-01** | AI / RAG | **LLM Hallucination:** Model recommends movies not present in the CINEMORA database or fabricates movie IDs. | 4 | 5 | **20** | **Critical** | Mitigated via `ChatService.ground()` & `GroundingTest` |
| **R-02** | Security | **JWT Theft via XSS:** Storing JWTs in `localStorage` exposes tokens if an XSS vulnerability is introduced. | 3 | 5 | **15** | **High** | Partially mitigated (Angular sanitization + token revocation); HttpOnly cookie planned |
| **R-03** | AI / RAG | **External LLM API Outage / Quota Exhaustion:** Gemini or OpenAI API fails, times out, or lacks an API key. | 4 | 4 | **16** | **High** | Mitigated via `DEMO_FALLBACK` & `LLM_ERROR_FALLBACK` modes |
| **R-04** | Media | **HLS Stream Unavailability:** Third-party public HLS test endpoints go offline or drop CORS headers. | 4 | 4 | **16** | **High** | Mitigated via automatic MP4 failover (`VideoAsset`) |
| **R-05** | Security | **Privilege Escalation / Unauthorized Admin Access:** Viewer attempts to call `/api/admin/*` or self-register as `ADMIN`. | 3 | 5 | **15** | **High** | Mitigated via dual URL + `@PreAuthorize`, forced `USER` signup, DB reload per request |
| **R-06** | Security | **Playback URL Leakage / Maturity Bypass:** Kids profile accesses R-rated video URL from movie metadata. | 3 | 5 | **15** | **High** | Mitigated: URLs omitted from `MovieDetailDto`; server checks maturity in `StreamingService` |
| **R-07** | AI / RAG | **High LLM Inference Latency (~10s):** Slow responses from Gemini degrade conversational UX. | 4 | 3 | **12** | **Medium** | Monitored; loading states & retrieval trace shown; streaming SSE planned |
| **R-08** | Security | **Malicious File Upload (Spoofed Artwork):** Attacker uploads executable/script disguised with `.jpg`/`.png` extension. | 3 | 4 | **12** | **Medium** | Mitigated via binary magic-byte inspection, 5 MB cap, UUID filenames (`UploadService`) |
| **R-09** | Scalability | **In-Memory Vector Search Bottleneck:** Brute-force cosine scan in `JpaVectorStore` degrades if catalogue grows past 10k+ titles. | 3 | 4 | **12** | **Medium** | Acceptable for 36–5,000 movies; `VectorStore` interface ready for pgvector/Qdrant |
| **R-10** | Media | **External Poster CDN (TMDB) Unreachable:** Broken poster/backdrop images if TMDB CDN is blocked or offline. | 3 | 3 | **9** | **Medium** | Mitigated via styled fallback placeholders on cards & heroes |
| **R-11** | Security | **Missing / Weak Production Secrets:** Deploying with default dev `JWT_SECRET` or committing `.env` to Git. | 2 | 5 | **10** | **Medium** | Mitigated: `.env` git-ignored; backend refuses to boot in `prod` without ≥32-byte `JWT_SECRET` |
| **R-12** | Data | **RAG Index Drift After Admin Edits:** Updated/deleted movies return stale recommendations in AI chat. | 3 | 3 | **9** | **Medium** | Mitigated via `MovieChangedEvent` auto-reindex + SHA-256 content hashes + manual reindex button |
| **R-13** | Data | **Database Schema Drift / Duplicate Seed Data:** Restarting containers duplicates seeded movies or breaks schema. | 2 | 4 | **8** | **Medium** | Mitigated via Flyway (`V1__schema.sql`, `V2__seed_catalogue.sql`) and `ddl-auto: none` |
| **R-14** | Performance | **Heavy Landing Animation Bundle:** GSAP + Lenis slows down authenticated streaming routes or low-end devices. | 2 | 3 | **6** | **Low** | Mitigated via lazy-loading (~54 kB gzip) on landing only & `prefers-reduced-motion` |
| **R-15** | Operations | **Host Port Collisions in Local/Docker Setup:** Conflicts with standard ports 3306, 4200, 8080. | 2 | 2 | **4** | **Low** | Mitigated via non-default ports (3307, 4300, 8088, 8090) configurable in `.env` |

---

## 3. Risk Priority Matrix (5×5 Heat Map)

```mermaid
flowchart TB
    subgraph Matrix["Risk Exposure Classification (CINEMORA)"]
        Crit["CRITICAL (Score 20)\n• R-01: LLM Hallucination"]
        High["HIGH (Score 15–16)\n• R-03: LLM Outage / Quota\n• R-04: HLS Stream Outage\n• R-02: JWT in localStorage\n• R-05: Admin Escalation\n• R-06: Maturity / URL Bypass"]
        Med["MEDIUM (Score 8–12)\n• R-07: LLM Latency (~10s)\n• R-08: Spoofed Uploads\n• R-09: Vector Search Scale\n• R-11: Weak Prod Secrets\n• R-10: TMDB CDN Offline\n• R-12: RAG Index Drift\n• R-13: Schema/Seed Drift"]
        Low["LOW (Score 4–6)\n• R-14: Landing Bundle Size\n• R-15: Port Collisions"]
    end
```

---

## 4. Detailed RMMM Plans for Top 6 High/Critical Risks

### R-01: LLM Hallucination of Non-Existent Movies (Score: 20)
- **Mitigation:** `PromptBuilder` instructs the LLM to recommend only numbered context titles using `[[movie:ID]]` tags. `ChatService.ground()` parses every citation and discards any ID absent from the `RetrievalService` candidate set.
- **Monitoring:** Automated regression test `GroundingTest` verifies hallucinated IDs are stripped; UI exposes the expandable *"How this answer was grounded"* trace showing exact retrieved candidates and cosine scores.
- **Management (Contingency):** If zero candidates pass the model-specific relevance threshold (`0.53` Gemini / `0.25` OpenAI), bypass LLM fabrication and return an explicit "no matching titles in catalogue" response.

### R-03: External LLM API Outage or Missing Key (Score: 16)
- **Mitigation:** Decouple AI behind `EmbeddingService` and `LlmService` interfaces with offline `LocalHashingEmbeddingService` and `DisabledLlmService` implementations.
- **Monitoring:** `GET /api/ai/status` reports active mode, provider, and index count; backend logs provider HTTP exceptions.
- **Management (Contingency):** Gracefully degrade to `DEMO_FALLBACK` (when key is absent) or `LLM_ERROR_FALLBACK` (when API call fails), displaying the closest catalogue matches with an explicit status badge.

### R-04: Third-Party HLS Stream Failure (Score: 16)
- **Mitigation:** Every movie is seeded with backup MP4 `video_assets` in `V2__seed_catalogue.sql`. `StreamUrlPolicy` enforces HTTPS on verified hosts.
- **Monitoring:** `VideoPlayerComponent` listens to `hls.js` fatal error events (`Hls.Events.ERROR`).
- **Management (Contingency):** Automatically switch playback to the next available MP4 `VideoAsset` source and notify the user cleanly if all sources fail.

### R-02: JWT Exposure via XSS in `localStorage` (Score: 15)
- **Mitigation:** Angular's built-in DOM sanitization prevents template XSS; `TokenRevocationService` invalidates JWTs server-side on logout; tokens expire after `JWT_EXPIRATION_MINUTES` (720 min).
- **Monitoring:** Security code reviews disallow `bypassSecurityTrustHtml` on user input; `AuthIntegrationTest` verifies revoked tokens receive `401 Unauthorized`.
- **Management (Contingency):** Rotate `JWT_SECRET` in `.env` to immediately invalidate all active sessions globally; future roadmap migrates token transport to `HttpOnly`, `SameSite=Strict` cookies.

### R-05: Privilege Escalation / Unauthorized Admin Access (Score: 15)
- **Mitigation:** Dual-layer enforcement: `SecurityConfig` URL matcher (`/api/admin/**` → `ADMIN`) plus `@PreAuthorize("hasRole('ADMIN')")` on controller methods. `JwtAuthenticationFilter` reloads user role and `enabled` status from MySQL on every request.
- **Monitoring:** `AdminAuthorizationTest` continuously validates `401` (anonymous), `403` (viewer), and `200` (admin) across all admin endpoints.
- **Management (Contingency):** Disable compromised accounts (`users.enabled = false`) or demote roles via Admin Users panel—effective immediately on the next API call.

### R-06: Playback URL Leakage & Maturity Bypass (Score: 15)
- **Mitigation:** `MovieDetailDto` and `MovieSummaryDto` intentionally omit `videoUrl`. Only `StreamingService` issues playback URLs after checking `Profile.maturityLevel` against `Movie.contentRating` and validating hosts via `StreamUrlPolicy`.
- **Monitoring:** `MovieApiTest` asserts no video URL leaks in catalogue JSON; `StreamUrlPolicyTest` and `AiRetrievalTest` validate host restrictions and `KIDS` filtering.
- **Management (Contingency):** Block unauthorized hosts immediately by updating `STREAMING_ALLOWED_HOSTS` in environment configuration without code changes.
