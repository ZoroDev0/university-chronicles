# Software Engineering Project Report
## CINEMORA — Intelligent Movie Streaming & Discovery Platform with a RAG-Powered AI Assistant

**Project Title:** CINEMORA  
**Technology Stack:** Angular 22 · Spring Boot 3.5 (Java 21) · MySQL 8 · Spring AI 1.1 · HLS.js · GSAP · Docker Compose  
**Codebase Scale:** 14,200 Production LOC (15,475 LOC including automated test suites)  
**Verification Status:** 94 Automated Tests Passing (64 Backend JUnit 5/MockMvc + 30 Frontend Vitest)

---

## Abstract

Modern video streaming platforms host vast catalogues, yet conventional keyword search struggles with natural-language intent such as *"an action movie under two hours with a strong female lead"* or *"something similar to Interstellar for a family audience."* Conversely, naive Large Language Model (LLM) chatbots frequently hallucinate titles that are unavailable in the platform's catalogue.

**CINEMORA** solves both challenges by integrating a full-featured, Netflix-inspired streaming platform with a **strictly grounded Retrieval-Augmented Generation (RAG) AI movie assistant**. Built using **Angular 22** (zoneless signals), **Spring Boot 3.5 (Java 21)**, **MySQL 8** with **Flyway**, and **Spring AI 1.1**, CINEMORA delivers adaptive HLS video streaming with automatic MP4 failover, resume-from-last-position playback, server-enforced maturity controls (`KIDS`, `TEEN`, `ADULT`), a protected Administrator Console with magic-byte upload validation, and a custom RAG pipeline that guarantees every AI recommendation exists in the live database.

---

## 1. Introduction

### 1.1 Problem Statement
1. **Rigid Content Discovery:** Standard title/genre filters fail to capture mood, theme, runtime constraints, and cross-title semantic similarity.
2. **Unreliable AI Recommendations:** Standalone LLMs recommend unavailable or fabricated titles without respecting user maturity restrictions or live catalogue updates.
3. **Security & Streaming Separation:** Exposing raw media URLs in catalogue metadata weakens access control and maturity enforcement.

### 1.2 Objectives
- Design and implement a clean, layered full-stack streaming platform using modern Java 21 and Angular 22 architectures.
- Build a transparent, hallucination-resistant RAG pipeline supporting both neural embeddings (Google Gemini / OpenAI) and an offline deterministic demo fallback.
- Enforce defense-in-depth security: BCrypt password hashing, stateless JWT with server-side logout revocation, dual-layer RBAC, maturity checks, playback URL allow-listing, and magic-byte image validation.
- Achieve high software reliability via automated unit/integration testing (94 tests) and reproducible multi-container Docker deployment.

---

## 2. System Architecture & Technology Stack

CINEMORA follows a clean, containerized three-tier architecture:

| Layer | Technologies Used | Key Architectural Decisions |
|---|---|---|
| **Frontend** | Angular 22 (standalone, signals, zoneless), TypeScript 6, RxJS, Reactive Forms, `hls.js`, GSAP, Lenis, SCSS | Same `/` route serves animated `LandingPage` to guests (`guestMatch`) and `HomePage` to signed-in users; lazy-loaded landing motion (~54 kB gzip) and `hls.js`. |
| **Backend** | Java 21, Spring Boot 3.5.16, Spring Web, Spring Security, Spring Data JPA, Bean Validation, `jjwt` 0.13 | 16 domain-oriented packages (`com.cinemora.*`); strict Controller → Service → Repository layering; JPA entities never leave services; uniform `ApiError` JSON responses. |
| **Database** | MySQL 8.0, Flyway (`V1__schema.sql`, `V2__seed_catalogue.sql`), H2 (MySQL mode for tests) | 18 normalized tables with foreign-key cascades, unique/check constraints, and `LONGBLOB` float32 vector storage; `ddl-auto: none`. |
| **AI / RAG** | Spring AI 1.1.8 (OpenAI-compatible client verified with Google Gemini `gemini-3.5-flash-lite` & `gemini-embedding-001`) | Pluggable `EmbeddingService`, `VectorStore`, and `LlmService` interfaces with offline `LocalHashingEmbeddingService` fallback. |
| **DevOps** | Docker multi-stage builds, Nginx reverse proxy, Docker Compose | Single-origin browser traffic via Nginx (`/api` and `/uploads` proxied to `BACKEND_URL`); non-root backend container; `.env`-driven configuration. |

---

## 3. Core Subsystem Implementation

### 3.1 Dual-Mode Public Landing & Streaming UI
- Signed-out visitors experience a GSAP + Lenis choreographed landing page featuring a 3D pointer-reactive poster wall, scroll-expanding showreel, pinned horizontal Top 10, stacking feature cards, and a live-typed AI demo—honoring `prefers-reduced-motion`.
- Signed-in members access a rotating featured hero, personalized rows (Continue Watching, Top Picks for You, Trending, Popular, genre rows, Series), paginated/filtered movie search, 1–5 star ratings, My List with optimistic UI updates, and viewing history.

### 3.2 Authorized Adaptive Video Streaming
- Movie detail DTOs (`MovieDetailDto`) deliberately omit raw video URLs.
- Playback requires calling `GET /api/stream/movies/{id}` (or `/trailer`, `/episodes/{id}`), where `StreamingService` verifies authentication, validates `Profile.maturityLevel` against `Movie.contentRating`, and enforces `StreamUrlPolicy` (HTTPS on allow-listed hosts or local `/uploads`).
- `VideoPlayerComponent` lazy-loads `hls.js` (using native HLS on Safari), fails over automatically to backup MP4 `VideoAsset` entries on fatal errors, supports keyboard shortcuts (`Space/K`, `←/→`, `↑/↓`, `F`, `M`), and persists resume progress periodically and on tab close (marking titles complete at ≥ 95%).

### 3.3 RAG-Powered AI Movie Assistant (`com.cinemora.ai`)
CINEMORA implements an end-to-end RAG architecture:
1. **Indexing (`MovieIndexingService`):** On startup and automatically on every admin movie mutation (`MovieChangedEvent`), `MovieDocumentBuilder` assembles rich movie documents, `TextChunker` splits them into overlapping story/profile chunks, and `EmbeddingService` stores float32 vectors in `movie_embeddings` (`JpaVectorStore`) with SHA-256 content hashes to skip unchanged titles.
2. **Query Analysis (`QueryAnalyzer`):** Parses structured constraints from free text—maximum runtime, release decade/year, family/kids intent, genres, and *"similar to Title"* anchors.
3. **Semantic Retrieval (`RetrievalService`):** Blends reference-movie centroids with query vectors, enforces hard constraints and profile maturity, aggregates chunk scores per movie, and applies model-specific relevance thresholds (`0.53` Gemini / `0.25` OpenAI).
4. **Citation Grounding (`ChatService.ground()`):** Prompt rules require `[[movie:ID]]` citations; post-processing strips any ID not present in the retrieved candidate set, eliminating hallucinated recommendations, and returns an expandable *"How this answer was grounded"* trace alongside labelled mode badges (`LLM`, `DEMO_FALLBACK`, `LLM_ERROR_FALLBACK`).

### 3.4 Administrator Console (`com.cinemora.admin`)
Protected by both URL-level rules and `@PreAuthorize("hasRole('ADMIN')")`, the console provides dashboard analytics, full movie/video-asset CRUD with automatic RAG re-indexing, genre management (returning `409 Conflict` if a genre is in use), artwork uploads verified by binary magic bytes (JPEG/PNG/WebP ≤ 5 MB), user role management, and one-click vector re-indexing.

---

## 4. Database Design Summary

Managed exclusively via Flyway migrations:
- **`V1__schema.sql`:** Defines **18 tables** (`users`, `profiles`, `revoked_tokens`, `genres`, `movies`, `movie_genres`, `video_assets`, `series`, `series_genres`, `seasons`, `episodes`, `watchlist_items`, `playback_progress`, `watch_history`, `ratings`, `chat_sessions`, `chat_messages`, `movie_embeddings`).
- **`V2__seed_catalogue.sql`:** Idempotently seeds **15 genres**, **36 movies** (with themes, mood, cast, and MP4 fallbacks), and **8 series** with seasons and episodes.

---

## 5. Security Engineering

- **Password Storage:** BCrypt with cost factor 12; zero plaintext storage or logging.
- **Session & Token Control:** Stateless HMAC-SHA JWT with issuer validation, configurable expiry (720 min), and database-backed `revoked_tokens` blacklist on logout. Every request reloads the user from MySQL so role changes or account disables take effect immediately.
- **Authorization:** Public registration always assigns `USER`; admin routes require `ADMIN` at both filter and method levels.
- **Input & Media Safety:** Bean Validation on all request DTOs, magic-byte file signature checks on uploads, and strict HTTPS host allow-listing on streaming URLs.

---

## 6. Software Estimation, Risk & Task Summary

- **Codebase Size:** 14,200 production LOC (14.20 KLOC) across 194 production files + 1,275 test LOC across 17 test files.
- **COCOMO Estimation (Semi-Detached):** Basic Effort = **58.57 PM**; Intermediate Effort (EAF = 0.506) = **29.64 PM** (~8.19 months for 4 developers); COCOMO II Cross-Check = **32.20 PM** (see `03-COCOMO-Estimation.md`).
- **Risk Management:** 15 project-specific risks evaluated; top risks (LLM hallucination, API outage, HLS failure, JWT/XSS, privilege escalation, maturity bypass) have active architectural mitigations and RMMM plans (see `04-Risk-Analysis.md`).
- **Schedule:** 20 structured tasks across 8 WBS phases with a 56-working-day Critical Path buffered to a 14-week academic delivery plan (see `05-Task-WBS-Schedule.md`).

---

## 7. Testing & Quality Assurance

CINEMORA maintains **94 automated tests** with **100% pass rate**:

| Test Suite | Framework | Results | Key Coverage |
|---|---|---|---|
| **Backend (`./mvnw test`)** | JUnit 5, MockMvc, Mockito, AssertJ, H2 (MySQL mode + real Flyway migrations) | **64 passed, 0 failed** | `AuthIntegrationTest`, `AdminAuthorizationTest`, `MovieApiTest`, `MovieServiceTest`, `WatchlistIntegrationTest`, `StreamUrlPolicyTest`, `AiRetrievalTest`, `GroundingTest`, `QueryAnalyzerTest`, `TextChunkerTest` |
| **Frontend (`ng test`)** | Vitest + jsdom | **30 passed, 0 failed** | Landing page & static fallback, `AuthService` persistence/expiry/logout, guards & interceptor, `MovieService`, `WatchlistService` optimistic rollback, pipes, pagination, `MovieCard`, sign-in flow |

---

## 8. Known Limitations & Future Scope

### Current Limitations
- Demo streams use open-licensed CC BY 3.0 Blender films without commercial DRM or signed CDN URLs.
- Brute-force in-memory cosine vector search suits catalogues up to several thousand titles but would need a dedicated vector database for massive catalogues.
- Single profile per account; no email verification or password reset flow; episode-level playback progress is not yet tracked.
- JWT is stored in `localStorage`; migrating to `HttpOnly` cookies would further harden against XSS.

### Future Enhancements
1. **Dedicated Vector Database:** Swap `JpaVectorStore` for `pgvector` or Qdrant behind the existing `VectorStore` interface.
2. **Token Streaming (SSE):** Stream LLM tokens progressively to reduce perceived ~10 s Gemini latency.
3. **Multi-Profile & Episode Resume:** Support Netflix-style multiple profiles per account and per-episode watch progress.
4. **HttpOnly Cookie Auth & Signed CDN URLs:** Upgrade session transport and media delivery for production-scale security.

---

## 9. Conclusion

CINEMORA demonstrates how classical software engineering discipline—rigorous requirements specification, modular layered architecture, normalized Flyway-managed persistence, defense-in-depth security, and comprehensive automated testing—combines seamlessly with modern AI engineering (grounded RAG retrieval) to deliver a resilient, verifiable, and production-structured streaming platform.

---

## 10. References
1. IEEE Std 830-1998 & ISO/IEC/IEEE 29148:2018 — *Software Requirements Specification*.
2. Boehm, B. W. (1981). *Software Engineering Economics* (COCOMO 81) & Boehm et al. (2000), *Software Cost Estimation with COCOMO II*.
3. OMG Unified Modeling Language (UML) 2.5.1 Specification.
4. Spring Boot 3.5, Spring Security 6, Spring AI 1.1, and Angular 22 Official Documentation.
5. CINEMORA Repository Artifacts (`README.md`, `V1__schema.sql`, `V2__seed_catalogue.sql`, `docker-compose.yml`).
