# Software Requirements Specification (SRS)
## CINEMORA — Intelligent Movie Streaming & Discovery Platform

**Document Standard:** IEEE Std 830 / ISO/IEC/IEEE 29148  
**Project Name:** CINEMORA  
**Version:** 1.0.0  
**Date:** December 2026  
**Prepared From:** Verified CINEMORA Codebase (`backend/`, `frontend/`, `docker-compose.yml`)

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [Overall Description](#2-overall-description)
3. [External Interface Requirements](#3-external-interface-requirements)
4. [System Features & Functional Requirements](#4-system-features--functional-requirements)
5. [Non-Functional Requirements](#5-non-functional-requirements)
6. [Database Requirements](#6-database-requirements)
7. [Requirements Traceability Matrix (RTM)](#7-requirements-traceability-matrix-rtm)

---

## 1. Introduction

### 1.1 Purpose
This Software Requirements Specification (SRS) defines the complete functional, non-functional, interface, security, and data requirements for **CINEMORA**, a full-stack movie and series streaming platform integrated with a Retrieval-Augmented Generation (RAG) AI movie assistant. This document serves as the authoritative reference for system architects, developers, testers, and academic evaluators.

### 1.2 Scope
CINEMORA delivers an end-to-end streaming and content discovery experience consisting of:
- **Public Marketing Landing Page:** Motion-choreographed landing experience at `/` for unauthenticated visitors using GSAP and Lenis.
- **Member Streaming Application:** Adaptive HLS/MP4 video playback, resume-from-last-position, catalogue search/filtering, series and episode browsing, personal watchlist ("My List"), viewing history, 1–5 star ratings, and personalized recommendations.
- **RAG-Powered AI Movie Assistant:** Conversational movie discovery backed by vector embeddings, query constraint extraction (runtime, decade, maturity, genre, similarity), strict citation grounding against the database, and labelled fallback modes (`LLM`, `DEMO_FALLBACK`, `LLM_ERROR_FALLBACK`).
- **Administrator Console:** Protected dashboard and CRUD console for managing movies, video assets, genres, artwork uploads, user roles, and on-demand AI vector re-indexing.

### 1.3 Definitions, Acronyms, and Abbreviations
| Term | Definition |
|---|---|
| **SRS** | Software Requirements Specification |
| **RAG** | Retrieval-Augmented Generation |
| **HLS** | HTTP Live Streaming (adaptive bitrate streaming protocol) |
| **JWT** | JSON Web Token (RFC 7519) used for stateless authentication |
| **RBAC** | Role-Based Access Control (`USER`, `ADMIN`) |
| **SPA** | Single-Page Application (Angular 22) |
| **DTO** | Data Transfer Object (Java records) |
| **LLM** | Large Language Model (Google Gemini / OpenAI via Spring AI) |
| **CDN** | Content Delivery Network |
| **CRUD** | Create, Read, Update, Delete |

### 1.4 References
- IEEE Std 830-1998, *IEEE Recommended Practice for Software Requirements Specifications*
- ISO/IEC/IEEE 29148:2018, *Systems and software engineering — Life cycle processes — Requirements engineering*
- CINEMORA Technical Documentation (`README.md`)
- Flyway Database Schema (`backend/src/main/resources/db/migration/V1__schema.sql`)

---

## 2. Overall Description

### 2.1 Product Perspective
CINEMORA is a containerized, three-tier web application:
1. **Presentation Tier:** Angular 22 standalone-component SPA (zoneless, signals-based) served by Nginx (`frontend/`), communicating with the backend via `/api` and `/uploads` reverse proxy.
2. **Application Tier:** Java 21 / Spring Boot 3.5 REST API (`backend/`) implementing Spring Security (JWT + revocation), Spring Data JPA, Flyway migrations, and a modular Spring AI 1.1 RAG pipeline.
3. **Data & External Services Tier:** MySQL 8 relational database (18 tables including binary float32 vector storage), local persistent upload volume, external LLM/Embedding API (Google Gemini or OpenAI-compatible), TMDB image CDN, and allow-listed HLS/MP4 media hosts.

### 2.2 Product Functions Summary
- Dual-mode root route (`/`): animated landing page for guests, streaming home for authenticated members.
- User registration, login, logout with server-side JWT revocation, and profile maturity controls (`KIDS`, `TEEN`, `ADULT`).
- Seeded catalogue of **36 movies**, **15 genres**, and **8 series** with seasons and episodes.
- Adaptive HLS playback via `hls.js` with automatic MP4 failover and automatic progress persistence (including on tab close).
- Semantic + constraint-aware AI assistant with persistent chat sessions and transparent retrieval trace.
- Role-protected Admin Console for full catalogue, genre, user, artwork, and AI index management.

### 2.3 User Classes and Characteristics
| User Class | Role | Description & Privileges |
|---|---|---|
| **Guest Visitor** | Unauthenticated | Views animated landing page (`/`), signs up (`/register`), or logs in (`/login`). Can check `/api/ai/status` and `/api/health`. |
| **Registered Viewer** | `USER` | Full access to streaming home, movies, series, search, HLS/MP4 playback (subject to profile maturity), My List, Watch History, Ratings, Recommendations, Profile settings, and AI Assistant. |
| **Administrator** | `ADMIN` | Inherits all `USER` capabilities plus access to `/admin` console: Dashboard analytics, Movie/Genre/Asset CRUD, artwork upload, User role management, and AI vector re-indexing. |

### 2.4 Operating Environment
- **Client:** Modern evergreen browsers (Chrome, Firefox, Edge, Safari) supporting ES2022, HTML5 Video, Media Source Extensions (for `hls.js`), and responsive viewports (390 px mobile to 4K desktop).
- **Server Runtime:** Java 21 LTS, Spring Boot 3.5.16, embedded Tomcat.
- **Database:** MySQL 8.0+ (H2 in MySQL compatibility mode for automated testing).
- **Containerization:** Docker Engine & Docker Compose (`mysql`, `backend`, `frontend` services).

### 2.5 Design and Implementation Constraints
- **Database Schema Governance:** Schema is exclusively managed by Flyway (`spring.jpa.hibernate.ddl-auto=none`).
- **DTO Isolation:** JPA entities must never be serialized directly in HTTP responses; all endpoints return immutable DTO records.
- **Playback URL Security:** Movie detail endpoints must never expose raw video URLs; playback URLs are issued exclusively by `/api/stream/*` after authentication, maturity verification, and host allow-list validation.
- **No Unconfigured Production Boot:** Outside the `dev` profile, the backend must refuse to start if `JWT_SECRET` (minimum 32-byte Base64 HMAC key) is absent.
- **Demo Media Policy:** Playback uses open-licensed CC BY 3.0 Blender demo streams rather than DRM-protected commercial streams.

### 2.6 Assumptions and Dependencies
- An OpenAI-compatible API key (Google Gemini or OpenAI) is optional; if omitted, the system operates cleanly in `DEMO_FALLBACK` mode using `LocalHashingEmbeddingService`.
- External poster artwork is fetched from TMDB CDN with graceful styled fallback placeholders when offline.

---

## 3. External Interface Requirements

### 3.1 User Interfaces
- **Design System:** Dark cinematic theme with custom SCSS tokens, typography (Inter, Outfit, Instrument Serif), responsive grid layouts, and keyboard-accessible controls.
- **Landing Page (`/`):** Preloader curtain, pointer-reactive 3D poster wall, velocity-skewed marquee, scroll-expanding showreel, pinned horizontal Top 10, stacking feature cards, pinned AI demo, FAQ, and email capture. Honors `prefers-reduced-motion`.
- **Streaming Shell:** Persistent top navigation bar with live search, hero banner, horizontal carousels, detail pages, custom video player overlay (play/pause, ±10s, seek bar with buffer preview, volume, quality switcher, fullscreen, keyboard shortcuts `Space/K`, `←/→`, `↑/↓`, `F`, `M`), AI chat panel with expandable grounding trace, and Admin sidebar layout.

### 3.2 Software & API Interfaces (REST `/api`)
All API responses follow JSON format. All errors conform to a single envelope:
`{ timestamp, status, error, message, path, fieldErrors }`.

| Module | Endpoints | Auth |
|---|---|---|
| **Auth & Profile** | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `GET/PUT /profile` | Public / JWT |
| **Catalogue** | `GET /movies`, `GET /movies/{id}`, `GET /movies/{id}/similar`, `GET /movies/featured\|trending\|popular\|recent\|search\|genre/{id}`, `GET /genres`, `GET /series`, `GET /series/{id}` | JWT / Public |
| **Streaming** | `GET /stream/movies/{id}`, `GET /stream/movies/{id}/trailer`, `GET /stream/episodes/{id}` | JWT + Maturity |
| **Personalization** | `GET/POST/DELETE /watchlist`, `/watchlist/ids`, `/watchlist/{movieId}`, `GET/DELETE /history`, `POST /history/progress`, `GET/DELETE /history/continue-watching`, `GET/PUT/DELETE /ratings/{movieId}`, `GET /recommendations` | JWT |
| **AI Assistant** | `GET /ai/status`, `POST /ai/chat`, `GET/DELETE /ai/sessions`, `GET /ai/sessions/{id}/messages` | Public status / JWT |
| **Admin** | `GET /admin/dashboard`, CRUD `/admin/movies`, `PATCH /admin/movies/{id}/featured`, `/admin/movies/{id}/assets`, CRUD `/admin/genres`, `POST /admin/uploads`, `GET/PATCH /admin/users`, `POST /admin/ai/reindex` | JWT + `ADMIN` |

### 3.3 Communications Interfaces
- HTTP/1.1 & HTTPS (JSON over REST).
- Nginx reverse proxy forwards `/api/*` and `/uploads/*` to `BACKEND_URL` so the browser communicates with a single origin.
- Outbound HTTPS to Google Gemini / OpenAI API (`/chat/completions`, `/embeddings`).

---

## 4. System Features & Functional Requirements

### FR-01: Landing Page & Guest Routing
- **FR-01.1:** The system shall render the animated `LandingPage` at `/` for unauthenticated visitors via Angular `guestMatch` guard.
- **FR-01.2:** The system shall lazy-load GSAP and Lenis animation logic (~54 kB gzip) solely on the landing route and disable heavy motion when `prefers-reduced-motion` is enabled.
- **FR-01.3:** Submitting an email in the landing hero CTA shall redirect to `/register` with the email pre-populated.

### FR-02: User Authentication & Authorization
- **FR-02.1:** Users shall register with unique email, password (BCrypt cost 12), and display name; self-registration shall always assign role `USER`.
- **FR-02.2:** Login shall validate credentials and issue a signed HMAC-SHA JWT (`token`, `expiresAt`, `user`) with configurable TTL (default 720 minutes).
- **FR-02.3:** Logout shall record the JWT ID (`jti`) in `revoked_tokens`, immediately invalidating subsequent requests bearing that token.
- **FR-02.4:** Every authenticated request shall re-verify user existence, enabled status, and current role from the database via `JwtAuthenticationFilter`.

### FR-03: User Profiles & Maturity Enforcement
- **FR-03.1:** Each user account shall own one `Profile` containing `display_name`, `avatar_color`, `maturity_level` (`KIDS`, `TEEN`, `ADULT`), and `preferred_language`.
- **FR-03.2:** The backend shall enforce `maturity_level` server-side on both streaming authorization (`StreamingService`) and AI retrieval (`RetrievalService`), blocking restricted content (e.g., R-rated films for `KIDS` profiles).

### FR-04: Movie & Series Catalogue Discovery
- **FR-04.1:** The system shall support paginated movie browsing with filtering by search query (title, director, cast, themes), genre, release year, and maximum duration, plus sorting by popularity, rating, year, recently added, A–Z, and runtime.
- **FR-04.2:** The Home page shall display a rotating featured hero and curated rows: Continue Watching, Top Picks for You, Trending, Popular, Action, Sci-Fi, Recently Added, Animated Adventures, and Series.
- **FR-04.3:** Movie detail pages shall display full metadata, cast/crew, themes, mood, user rating control, watchlist toggle, and "More Like This" recommendations combining vector similarity and genre overlap.
- **FR-04.4:** Series pages shall display series spotlights, season selectors, and episode lists with direct episode playback.

### FR-05: Authorized Adaptive Video Streaming
- **FR-05.1:** `StreamingService` shall authorize playback requests by verifying JWT authentication, profile maturity eligibility, and URL compliance against `StreamUrlPolicy` (HTTPS on allow-listed hosts or local `/uploads`).
- **FR-05.2:** `VideoPlayerComponent` shall lazy-load `hls.js` for HLS streams (using native HLS on Safari) and automatically fail over to alternate MP4 `VideoAsset` renditions on fatal playback errors.
- **FR-05.3:** The player shall support play/pause, ±10s seek, buffered progress bar with hover timestamp, volume/mute, quality level selection, fullscreen, and keyboard shortcuts.

### FR-06: Watchlist, Viewing History & Playback Progress
- **FR-06.1:** Users shall add and remove movies from their personal watchlist (`watchlist_items`) with database-enforced uniqueness and optimistic UI updates with rollback on error.
- **FR-06.2:** The player shall periodically save playback position (`position_seconds`, `duration_seconds`) to `playback_progress` and flush final progress on tab close (`pagehide`/`beforeunload`).
- **FR-06.3:** Titles reaching ≥ 95% playback shall be marked `completed = true` and removed from Continue Watching while remaining in `watch_history`.

### FR-07: Ratings & Personalized Recommendations
- **FR-07.1:** Authenticated users shall create, update, or delete a 1–5 star rating per movie (`ratings` table with check constraint `score BETWEEN 1 AND 5`).
- **FR-07.2:** `RecommendationService` shall generate personalized "Top Picks for You" derived from the user's watch history, ratings, and watchlist.

### FR-08: RAG-Powered AI Movie Assistant
- **FR-08.1:** `MovieIndexingService` shall build semantic documents (`MovieDocumentBuilder`), split them into sentence-aligned overlapping chunks (`TextChunker`), compute float32 embeddings (`EmbeddingService`), and persist them in `movie_embeddings` (`JpaVectorStore`) using SHA-256 content hashes to skip unchanged titles.
- **FR-08.2:** `QueryAnalyzer` shall extract structured constraints from natural language queries (e.g., maximum runtime, release decade/year range, family/kids intent, genre keywords, and "similar to `<Title>`" references).
- **FR-08.3:** `RetrievalService` shall perform cosine-similarity search with reference-movie centroid blending, apply hard constraints and maturity filters, aggregate chunk scores per movie, and filter by model-specific relevance thresholds (`0.53` for Gemini, `0.25` for OpenAI).
- **FR-08.4:** `ChatService.ground()` shall parse `[[movie:ID]]` citations from LLM output, discard any ID not present in the retrieved candidate set (preventing hallucinations), strip raw markers, and return clean prose alongside verified movie cards and a retrieval trace.
- **FR-08.5:** The assistant shall clearly label responses with `LLM`, `DEMO_FALLBACK`, or `LLM_ERROR_FALLBACK`, and explicitly state when no catalogue title satisfies the query.
- **FR-08.6:** Chat sessions (`chat_sessions`) and messages (`chat_messages`) shall be persisted per user with strict owner authorization checks.

### FR-09: Administrator Console & Asset Management
- **FR-09.1:** Admin endpoints shall be protected by both URL-level security rules (`/api/admin/**`) and method-level `@PreAuthorize("hasRole('ADMIN')")`.
- **FR-09.2:** The Admin Dashboard shall display aggregate metrics: total users, total movies/series, total plays, popular titles, genre distribution, and AI vector index status.
- **FR-09.3:** Administrators shall create, edit, feature-toggle, and delete movies and associated video assets; every movie mutation shall trigger `MovieChangedEvent` to automatically re-index the movie in the vector store.
- **FR-09.4:** Administrators shall manage genres; attempting to delete a genre assigned to existing movies shall return HTTP `409 Conflict`.
- **FR-09.5:** `UploadService` shall accept only JPEG, PNG, or WebP images ≤ 5 MB, verified via binary magic-byte inspection, stored under randomized filenames.
- **FR-09.6:** Administrators shall view users, update user roles (`USER` ↔ `ADMIN`), and trigger full AI catalogue re-indexing (`POST /api/admin/ai/reindex`).

---

## 5. Non-Functional Requirements

| Category | Requirement ID | Specification |
|---|---|---|
| **Performance** | NFR-01 | Catalogue and auth REST endpoints shall respond in < 300 ms under normal load; landing animation bundle (~54 kB gzip) and `hls.js` shall be lazy-loaded. |
| **Performance (AI)** | NFR-02 | Vector similarity retrieval over the in-memory cosine index shall complete in < 50 ms; end-to-end LLM response time depends on external provider (~8–12 s for Gemini). |
| **Security** | NFR-03 | Passwords hashed with BCrypt (cost 12); JWT signed with ≥ 256-bit HMAC key; server-side token revocation on logout; RBAC enforced at filter + method layers; magic-byte upload validation; playback URL allow-listing. |
| **Reliability** | NFR-04 | Automatic MP4 failover when HLS stream fails; automatic fallback to `LLM_ERROR_FALLBACK` if external LLM provider is unreachable; Flyway idempotent migrations. |
| **Usability** | NFR-05 | Responsive UI across mobile (390 px), tablet, and desktop; keyboard-accessible player shortcuts; `prefers-reduced-motion` support; clear loading, empty, and error states. |
| **Maintainability** | NFR-06 | Modular domain-packaged Spring Boot backend (16 packages, 115 classes) and standalone Angular 22 feature modules (48 TS files); 94 automated unit/integration tests (64 backend + 30 frontend). |
| **Portability** | NFR-07 | Multi-stage Dockerfiles for backend (non-root user) and frontend (Nginx template); single-command `docker compose up -d --build` deployment. |

---

## 6. Database Requirements

The relational schema (`V1__schema.sql`) comprises **18 normalized tables** in MySQL 8 with referential integrity (`ON DELETE CASCADE`), unique constraints, check constraints, and secondary indexes:

1. `users` — Core credentials, role (`USER`/`ADMIN`), enabled flag.
2. `profiles` — 1:1 user display name, avatar color, maturity level (`KIDS`/`TEEN`/`ADULT`).
3. `revoked_tokens` — Logged-out JWT `jti` blacklist with expiry index.
4. `genres` — Unique genre names and URL slugs (15 seeded).
5. `movies` — Core film metadata, themes, mood, cast, featured/trending flags, view counts (36 seeded).
6. `movie_genres` — Many-to-many join between `movies` and `genres`.
7. `video_assets` — Additional `FEATURE`/`TRAILER` renditions in `HLS`/`MP4` format.
8. `series` — TV series metadata (8 seeded).
9. `series_genres` — Many-to-many join between `series` and `genres`.
10. `seasons` — Ordered seasons per series.
11. `episodes` — Ordered episodes per season with runtime and video URL.
12. `watchlist_items` — Per-user saved movies with unique `(user_id, movie_id)`.
13. `playback_progress` — Current resume position per `(user_id, movie_id)` and completion flag.
14. `watch_history` — Append-only viewing session audit log.
15. `ratings` — Per-user 1–5 star scores with unique `(user_id, movie_id)` and check constraint.
16. `chat_sessions` — User-owned AI assistant conversation threads.
17. `chat_messages` — Ordered `USER`/`ASSISTANT` messages, mode badge, and referenced movie IDs.
18. `movie_embeddings` — Chunked float32 `LONGBLOB` vectors, dimensions, model name, and SHA-256 content hash.

---

## 7. Requirements Traceability Matrix (RTM)

| Req ID | Feature Area | Backend Implementation | Frontend Implementation | Verification (Tests) |
|---|---|---|---|---|
| FR-01 | Landing Page | — | `landing/landing.page.ts`, `landing.motion.ts` | `landing.page.spec.ts` |
| FR-02 | Auth & JWT | `auth/*`, `security/*` | `auth/*`, `core/auth/*` | `AuthIntegrationTest`, `auth.spec.ts` |
| FR-03 | Profile & Maturity | `profile/*`, `StreamingService`, `RetrievalService` | `profile/profile.page.ts` | `AiRetrievalTest`, `StreamUrlPolicyTest` |
| FR-04 | Catalogue & Series | `movie/*`, `genre/*`, `series/*` | `home/*`, `movies/*`, `series/*` | `MovieApiTest`, `MovieServiceTest` |
| FR-05 | HLS Streaming | `streaming/*` | `player/player.page.ts`, `video-player.component.ts` | `StreamUrlPolicyTest` |
| FR-06 | Watchlist & History | `watchlist/*`, `history/*` | `watchlist/*`, `history/*` | `WatchlistIntegrationTest`, `watchlist.spec.ts` |
| FR-07 | Ratings & Recs | `rating/*`, `recommendation/*` | `movies/movie-details.page.ts`, `home/home.page.ts` | `MovieApiTest` |
| FR-08 | AI RAG Assistant | `ai/*` (chat, rag, embedding, vector, llm) | `ai-assistant/assistant.page.ts` | `AiRetrievalTest`, `GroundingTest`, `QueryAnalyzerTest`, `TextChunkerTest` |
| FR-09 | Admin Console | `admin/*` | `admin/*` | `AdminAuthorizationTest` |
