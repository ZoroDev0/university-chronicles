<div align="center">

# CINEMORA

<!-- uc-header:start -->

<p align="center">
  <img src="https://img.shields.io/badge/College%20project-15131a?style=flat-square" alt="College project">
  <img src="https://img.shields.io/badge/Status-Ready%20to%20host-b7791f?style=flat-square" alt="Status: Ready to host">
  <img src="https://img.shields.io/badge/Angular-30363d?style=flat-square" alt="Angular">
  <img src="https://img.shields.io/badge/Spring%20Boot-30363d?style=flat-square" alt="Spring Boot">
  <img src="https://img.shields.io/badge/MySQL-30363d?style=flat-square" alt="MySQL">
</p>

<p align="center"><a href="docs/assignment">Documents</a> · <a href="../README.md">All projects</a> · Hosting: Railway (several services)</p>

<!-- uc-header:end -->


**An intelligent movie streaming & discovery platform with a RAG-powered AI movie assistant.**

Angular 22 · Spring Boot 3.5 (Java 21) · MySQL 8 · Spring AI · GSAP

![Java](https://img.shields.io/badge/Java-21-E11D2E?style=flat-square&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.5-6DB33F?style=flat-square&logo=springboot&logoColor=white)
![Angular](https://img.shields.io/badge/Angular-22-DD0031?style=flat-square&logo=angular&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?style=flat-square&logo=mysql&logoColor=white)
![Spring AI](https://img.shields.io/badge/Spring%20AI-1.1-6DB33F?style=flat-square&logo=spring&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)
![Tests](https://img.shields.io/badge/tests-94%20passing-22C55E?style=flat-square)

<img src="docs/screenshots/landing-motion.gif" alt="CINEMORA landing page motion: preloader, hero, showreel, Top 10 and AI scene" width="100%" />

<sub>The animated landing page (GSAP + Lenis), recorded from the running app.</sub>

</div>

---

## Contents

- [Overview](#overview)
- [Screenshots](#screenshots)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [AI movie assistant (RAG)](#ai-movie-assistant-rag)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Deployment notes](#deployment-notes)
- [REST API](#rest-api)
- [Database](#database)
- [Security](#security)
- [Testing](#testing)
- [Known limitations](#known-limitations)
- [Demonstration script](#demonstration-script)
- [Credits & licensing](#credits--licensing)

---

## Overview

CINEMORA is a Netflix-inspired streaming platform with original branding, built as a full-stack academic project.

- **Viewers** browse a catalogue of 36 films and 8 series, stream adaptive HLS video that resumes where they stopped, keep a personal list, rate titles, and ask an AI assistant for recommendations.
- **The AI assistant** uses retrieval-augmented generation: it only recommends movies that exist in the database, and it says so when nothing fits.
- **Administrators** manage movies, genres, artwork, video sources and user roles from a protected console.

Signed-out visitors land on an animated marketing page at `/`. Signed-in members get the streaming home page at the same URL.

## Screenshots

### Landing page (signed-out visitors)

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/01-landing-hero.jpg" alt="Landing hero with 3D poster wall" /><br /><sub><b>Hero:</b> 3D poster wall that follows the pointer, masked headline reveal, email capture.</sub></td>
    <td width="50%"><img src="docs/screenshots/02-landing-showreel.jpg" alt="Showreel section" /><br /><sub><b>Showreel:</b> a framed video that expands to full-bleed while pinned.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/03-landing-top10.jpg" alt="Pinned horizontal Top 10" /><br /><sub><b>Top 10:</b> pinned horizontal gallery driven by vertical scroll.</sub></td>
    <td><img src="docs/screenshots/04-landing-features.jpg" alt="Stacking feature cards" /><br /><sub><b>Features:</b> sticky cards that stack and recede.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/05-landing-ai.jpg" alt="AI demo scene" /><br /><sub><b>AI scene:</b> the prompt types itself, then grounded picks flip in.</sub></td>
    <td><img src="docs/screenshots/06-landing-finale.jpg" alt="Finale with wordmark" /><br /><sub><b>Finale:</b> call to action and giant wordmark.</sub></td>
  </tr>
</table>

### Streaming app

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/08-home.jpg" alt="Home page hero" /><br /><sub><b>Home:</b> rotating featured hero with Play / More Info / My List.</sub></td>
    <td width="50%"><img src="docs/screenshots/09-home-rows.jpg" alt="Continue watching and personal picks" /><br /><sub><b>Rows:</b> Continue Watching with progress bars, and AI "Top Picks for You".</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/10-movie-details.jpg" alt="Movie details" /><br /><sub><b>Details:</b> backdrop hero, metadata, trailer, My List, star rating.</sub></td>
    <td><img src="docs/screenshots/11-movie-details-similar.jpg" alt="More like this" /><br /><sub><b>More Like This:</b> embedding similarity combined with genre overlap.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/12-browse.jpg" alt="Browse with filters" /><br /><sub><b>Browse:</b> genre chips, sorting, runtime filter, pagination.</sub></td>
    <td><img src="docs/screenshots/13-my-list.jpg" alt="My List" /><br /><sub><b>My List:</b> a per-user watchlist stored on the server.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/14-series.jpg" alt="Series" /><br /><sub><b>Series:</b> spotlight, then seasons and episodes.</sub></td>
    <td><img src="docs/screenshots/16-player.jpg" alt="Video player" /><br /><sub><b>Player:</b> HLS.js adaptive streaming, resume, quality, fullscreen.</sub></td>
  </tr>
</table>

### AI assistant

<p align="center">
  <img src="docs/screenshots/15-ai-assistant.jpg" alt="AI assistant answering with grounded recommendations" width="85%" /><br />
  <sub>A real answer from Gemini, with reference cards and the expandable <i>"How this answer was grounded"</i> trace (embedding model, filters, retrieved candidates and scores).</sub>
</p>

### Admin console, sign-in and mobile

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/19-admin-dashboard.jpg" alt="Admin dashboard" /><br /><sub><b>Dashboard:</b> users, catalogue, plays, popular titles, genre distribution, AI index status.</sub></td>
    <td width="50%"><img src="docs/screenshots/20-admin-movies.jpg" alt="Admin movie management" /><br /><sub><b>Movies:</b> search, feature toggle, edit, delete with confirmation.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/21-admin-movie-form.jpg" alt="Admin movie form" /><br /><sub><b>Movie form:</b> validation, genre chips, artwork upload, video sources.</sub></td>
    <td><img src="docs/screenshots/07-sign-in.jpg" alt="Sign in" /><br /><sub><b>Sign in:</b> drifting poster wall behind a glass card.</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/17-mobile-home.jpg" alt="Mobile home" width="26%" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/18-mobile-details.jpg" alt="Mobile details" width="26%" /><br />
  <sub>Responsive layout on a 390 px phone screen.</sub>
</p>

## Features

| Area | What is implemented |
|---|---|
| **Landing page** | Public page at `/` built with GSAP (ScrollTrigger, SplitText, TextPlugin) and Lenis smooth scrolling: preloader and curtain reveal, pointer-reactive 3D poster wall, velocity-skewed genre marquee, scroll-expanding showreel, word-by-word manifesto, pinned horizontal Top 10, stacking feature cards, pinned AI demo, live stat counters, FAQ and wordmark finale. Honours `prefers-reduced-motion`; the animation code (~54 kB gzip) is lazy-loaded only on this page |
| **Home** | Rotating featured hero, plus rows for Continue Watching, Top Picks for You, Trending (ranked), Popular, Action, Sci-Fi, Recently Added, Animated Adventures and Series |
| **Catalogue** | Paging, sorting (popularity, rating, year, recently added, A–Z, runtime), genre filter, runtime filter, search across title, director, cast and themes |
| **Movie details** | Backdrop hero, genres, cast and crew, themes and mood, Play/Resume, Trailer, My List, 1–5 star rating, "More Like This" |
| **Series** | Series catalogue, spotlight, season and episode browser, episode playback |
| **Player** | HLS via hls.js (lazy-loaded), native HLS on Safari, automatic failover to MP4 sources, play/pause, ±10 s, seek bar with buffer and hover time, volume, quality selector, fullscreen, keyboard shortcuts (Space/K, ←/→, ↑/↓, F, M), resume, progress saving (including on tab close) |
| **My List & history** | Server-side per-user watchlist (duplicates prevented), viewing log, Continue Watching with progress, completion at 95% |
| **Accounts** | Register, login, logout with token revocation, JWT, BCrypt (cost 12), USER/ADMIN roles, route guards, HTTP interceptor |
| **Profiles** | Display name, avatar colour and maturity level (KIDS / TEEN / ADULT), enforced by the server on streaming and AI retrieval |
| **AI assistant** | RAG chat with persistent sessions, movie reference cards, a visible retrieval trace, and labelled fallback modes |
| **Admin** | Dashboard, movie create/edit/delete with validation, image upload, video sources, featured toggle, genre management, user role management, confirmation dialogs, AI re-index |

## Tech stack

| Layer | Technologies |
|---|---|
| Frontend | Angular 22 (standalone components, signals, zoneless), TypeScript, RxJS, Reactive Forms, hls.js, GSAP, Lenis, SCSS design system |
| Backend | Java 21, Spring Boot 3.5, Spring Web, Spring Security, Spring Data JPA / Hibernate, Bean Validation, jjwt, Maven |
| Database | MySQL 8 with Flyway migrations (H2 in MySQL mode for tests) |
| AI | Spring AI 1.1 (OpenAI-compatible client), verified with Google Gemini; offline lexical fallback embedding |
| Delivery | Docker multi-stage builds, nginx (SPA + reverse proxy), Docker Compose |
| Testing | JUnit 5, MockMvc, Mockito, AssertJ; Vitest + jsdom |

## Architecture

```mermaid
flowchart LR
    subgraph Browser
        SPA["Angular SPA<br/>signals · guards · interceptor"]
        HLS["hls.js player"]
    end
    subgraph Server["Spring Boot API"]
        SEC["Spring Security<br/>JWT filter"]
        CTRL["Controllers"]
        SVC["Services"]
        AI["AI module<br/>embedding · vector store · retrieval · prompt · LLM"]
        REPO["Spring Data JPA"]
    end
    DB[("MySQL 8<br/>Flyway")]
    LLM["Gemini / OpenAI<br/>via Spring AI"]
    MEDIA["Public HLS / MP4<br/>demo media"]
    IMG["TMDB image CDN"]

    SPA -- "/api (JSON)" --> SEC --> CTRL --> SVC --> REPO --> DB
    SVC --> AI --> REPO
    AI -. "chat + embeddings" .-> LLM
    SPA -. posters .-> IMG
    HLS -. "authorised URLs" .-> MEDIA
```

- **Layering:** controllers only translate HTTP; business rules live in services; entities never leave the service layer, and every response is a DTO record.
- **Errors:** every failure uses one JSON shape, `{ timestamp, status, error, message, path, fieldErrors }`.
- **Streaming URLs:** `StreamingService` returns playback URLs only after authentication, a maturity check and a host allow-list check. Movie detail responses never contain the video URL.

## AI movie assistant (RAG)

```mermaid
flowchart TB
    subgraph Indexing["Indexing (startup + after every admin change)"]
        M[Movie metadata] --> P[Text preparation<br/>MovieDocumentBuilder]
        P --> C[Chunking<br/>TextChunker]
        C --> E[Embedding<br/>EmbeddingService]
        E --> V[(Vector store<br/>movie_embeddings)]
    end
    subgraph Answering["Answering a question"]
        Q[User question] --> A[Query analysis<br/>runtime · decade · family · similar-to · genres]
        A --> R[Semantic retrieval<br/>+ hard filters + maturity]
        V --> R
        R --> X[Context construction<br/>PromptBuilder]
        X --> L[LLM<br/>Spring AI ChatModel]
        L --> G[Citation grounding<br/>drops IDs that were not retrieved]
        G --> O[Answer + movie cards + trace]
    end
```

| Step | Implementation |
|---|---|
| Text preparation | `MovieDocumentBuilder`: title, year, genres, synopsis, themes, mood, director, cast, language, runtime label, rating |
| Chunking | `TextChunker`: sentence-aligned overlapping chunks, each prefixed with the title; a story chunk plus a profile chunk per movie |
| Embeddings | `SpringAiEmbeddingService` (Spring AI `OpenAiEmbeddingModel`) or the offline `LocalHashingEmbeddingService`; bulk indexing batches 10 movies per request |
| Vector storage | `VectorStore` → `JpaVectorStore`: float32 vectors in MySQL with an in-memory cosine index; content hashes skip unchanged movies, and switching models re-embeds automatically |
| Query analysis | `QueryAnalyzer`: "under two hours", "from the 90s", "after 2015", "for kids", "similar to *Title*", genre mentions |
| Retrieval | `RetrievalService`: reference-movie centroid blending, hard filters, profile maturity, per-movie score aggregation, model-specific relevance threshold |
| Generation | `PromptBuilder` (strict grounding rules, numbered context with IDs) → `SpringAiLlmService` with conversation history |
| Grounding | `ChatService.ground()` keeps only `[[movie:ID]]` citations that were actually retrieved and strips the markers |

**How each answer is labelled**

| Mode | When it happens | What the user sees |
|---|---|---|
| `LLM` | An API key is configured | The model's answer, with an *AI* badge |
| `DEMO_FALLBACK` | No API key | A templated answer built from local search, starting with "Demo mode: …", with a **DEMO MODE** badge |
| `LLM_ERROR_FALLBACK` | The provider call failed | The closest catalogue matches, with an "AI unavailable" label |

If nothing in the catalogue passes the relevance threshold, the assistant says so instead of guessing.

**Using Google Gemini** (the verified configuration) in `.env`:

```dotenv
AI_API_KEY=<your Google AI Studio key>
AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai
AI_COMPLETIONS_PATH=/chat/completions
AI_EMBEDDINGS_PATH=/embeddings
AI_CHAT_MODEL=gemini-3.5-flash-lite
AI_EMBEDDING_MODEL=gemini-embedding-001
```

For OpenAI, set only `AI_API_KEY`; the defaults are `gpt-4o-mini` and `text-embedding-3-small`.

## Project structure

```text
.
├── backend/                         Spring Boot API (Maven wrapper included)
│   ├── src/main/java/com/cinemora/
│   │   ├── admin/                   dashboard, movie/genre/user management, uploads
│   │   ├── ai/                      embedding · vector · rag · llm · chat (RAG assistant)
│   │   ├── auth/  security/         registration, login, JWT filter, token revocation
│   │   ├── movie/ genre/ series/    catalogue
│   │   ├── streaming/               authorised playback, URL allow-list, video assets
│   │   ├── watchlist/ history/ rating/ recommendation/ profile/ user/
│   │   └── common/ config/          errors, paging, properties, web config
│   ├── src/main/resources/
│   │   ├── application*.yml         dev / prod profiles
│   │   └── db/migration/            V1__schema.sql, V2__seed_catalogue.sql
│   ├── src/test/                    64 JUnit tests (H2, MySQL mode)
│   └── Dockerfile
├── frontend/                        Angular 22 SPA
│   ├── src/app/
│   │   ├── core/                    models, auth (service, guards, interceptor), API services
│   │   ├── shared/                  navbar, movie card/carousel, hero, states, dialogs, pipes
│   │   ├── landing/                 animated landing page + GSAP/Lenis motion module
│   │   ├── home/ movies/ series/ player/ watchlist/ history/
│   │   ├── ai-assistant/ profile/ admin/ auth/
│   ├── proxy.conf.json              dev proxy: /api and /uploads → :8090
│   ├── nginx.conf                   production SPA server + API reverse proxy (templated)
│   └── Dockerfile
├── docs/screenshots/                README images and landing GIF
├── docker-compose.yml               mysql + backend + frontend
└── .env.example                     configuration template
```

## Getting started

### Ports

| Service | Docker | Local development |
|---|---|---|
| Web app | http://localhost:8088 | http://localhost:4300 |
| API | http://localhost:8090 | http://localhost:8090 |
| MySQL | localhost:3307 | localhost:3307 |

These ports avoid the commonly used 8080, 8081, 3306 and 4200. Change them in `.env` if needed.

### Option A: Docker (one command)

Requirements: Docker Desktop.

```bash
cp .env.example .env
# Edit .env: DB_PASSWORD, MYSQL_ROOT_PASSWORD, JWT_SECRET (e.g. `openssl rand -base64 64`),
# and optionally AI_API_KEY.
docker compose up -d --build
```

Open http://localhost:8088. With `DEMO_SEED_USERS=true`, the demo admin and viewer accounts from `.env` are created on first start (existing accounts are never modified).

```bash
docker compose logs -f backend   # watch startup, migrations, RAG indexing
docker compose down              # stop
docker compose down -v           # stop and delete database + uploads
```

### Option B: Local development

Requirements: Java 21, Node 20+ (tested with Node 24), Docker (for MySQL) or a local MySQL 8 server.

```bash
# 1) Database only
docker compose up -d mysql

# 2) Backend on :8090. The dev profile is the default and includes a dev JWT key and demo users.
cd backend
DB_PASSWORD=<DB_PASSWORD from .env> ./mvnw spring-boot:run
#   Windows CMD:  set DB_PASSWORD=... && mvnw.cmd spring-boot:run
#   PowerShell:   $env:DB_PASSWORD="..."; .\mvnw.cmd spring-boot:run

# 3) Frontend on :4300 (proxies /api and /uploads to :8090)
cd frontend
npm install
npm start
```

On first start Flyway creates the schema and seeds the catalogue, and the RAG index is built (the log shows `RAG index ready …`).

**Development demo accounts** (dev profile defaults; never use them in production):

| Role | Email | Password |
|---|---|---|
| Admin | `admin@cinemora.dev` | `Admin@12345` |
| Viewer | `demo@cinemora.dev` | `Demo@12345` |

## Configuration

All settings come from environment variables; see `.env.example` and `backend/src/main/resources/application*.yml`.

| Variable | Default | Purpose |
|---|---|---|
| `SPRING_PROFILES_ACTIVE` | `dev` (Docker: `prod`) | `dev` adds a dev JWT key and demo users; `prod` requires every secret from the environment |
| `PORT` / `SERVER_PORT` | `8090` | Backend HTTP port (`PORT` takes precedence, for container platforms) |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | local MySQL on 3307 | Database connection |
| `DB_POOL_MIN_IDLE`, `DB_POOL_IDLE_TIMEOUT` | `0`, `60000` | Prod connection-pool tuning, so idle containers can sleep |
| `JWT_SECRET` | *(none in prod)* | Base64 HMAC key of at least 32 bytes; the app refuses to start without it outside dev |
| `JWT_EXPIRATION_MINUTES` | `720` | Token lifetime |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:4300` | Allowed browser origins |
| `STREAMING_ALLOWED_HOSTS` | Mux, Unified Streaming, Google Storage, Blender, test-videos | Hosts whose media URLs may be handed to players |
| `UPLOADS_DIR` | `./uploads` | Where admin-uploaded artwork is stored |
| `DEMO_SEED_USERS`, `DEMO_ADMIN_*`, `DEMO_USER_*` | off in prod | One-time demo account creation |
| `AI_PROVIDER` | `openai` | `openai` (any OpenAI-compatible API) or `none` |
| `AI_API_KEY` (or `OPENAI_API_KEY`) | *(empty)* | Enables the LLM and neural embeddings; empty means demo mode |
| `AI_BASE_URL`, `AI_COMPLETIONS_PATH`, `AI_EMBEDDINGS_PATH` | OpenAI endpoints | Provider endpoint (see Gemini above) |
| `AI_CHAT_MODEL`, `AI_EMBEDDING_MODEL` | `gpt-4o-mini`, `text-embedding-3-small` | Model names |
| `AI_MIN_RELEVANCE` | `0` (auto) | Retrieval threshold; auto picks 0.53 for Gemini and 0.25 for OpenAI embeddings |
| `BACKEND_URL` | `http://backend:8080` | *Frontend container:* where nginx proxies `/api` and `/uploads` |
| `NGINX_RESOLVER` | the container's DNS server | *Frontend container:* DNS resolver nginx uses to look up `BACKEND_URL` |
| `MYSQL_PORT`, `BACKEND_PORT`, `FRONTEND_PORT` | `3307`, `8090`, `8088` | Host ports published by Docker Compose |

## Deployment notes

- **Images:** both containers are self-contained multi-stage builds.
  - The backend runs as a non-root user on container port 8080 (or `$PORT`).
  - The frontend is nginx serving the built SPA, rendering its config from a template at startup.
- **Separate hosting:** the frontend container finds the API through `BACKEND_URL`. Point it at any backend URL, including an HTTPS URL, and nginx proxies `/api/*` and `/uploads/*` to it. The browser only ever talks to one origin, so no CORS setup is needed.
- **Persistence:** the database schema is owned by Flyway (`ddl-auto: none`). Uploaded artwork lives in `UPLOADS_DIR`; mount a volume there (Compose uses the `uploads` volume).
- **Secrets:** keep secrets in environment variables. `.env` is git-ignored, and `.env.example` contains placeholders only.

## REST API

All endpoints are under `/api`. 🔒 = JWT required · 🛡 = ADMIN only (enforced by the URL rule **and** `@PreAuthorize`).

| Method | Endpoint | Notes |
|---|---|---|
| POST | `/auth/register`, `/auth/login` | Returns `{ token, expiresAt, user }` |
| POST | `/auth/logout` 🔒 | Revokes the current token |
| GET | `/auth/me` 🔒 · GET/PUT `/profile` 🔒 | Current user and profile settings |
| GET | `/movies?q&genre&genreId&year&maxDuration&page&size&sort` | Paged catalogue |
| GET | `/movies/{id}`, `/movies/{id}/similar` | Details never include the playback URL |
| GET | `/movies/featured`, `/trending`, `/popular`, `/recent`, `/search?q`, `/genre/{genreId}` | Home rows and search |
| GET | `/genres`, `/series`, `/series/{id}` | |
| GET | `/stream/movies/{id}` 🔒 · `/stream/movies/{id}/trailer` 🔒 · `/stream/episodes/{id}` 🔒 | Authorised playback info (sources, resume position) |
| GET/POST/DELETE | `/watchlist`, `/watchlist/ids`, `/watchlist/{movieId}` 🔒 | Idempotent add |
| GET/DELETE | `/history` 🔒 · POST `/history/progress` 🔒 · GET/DELETE `/history/continue-watching[/{movieId}]` 🔒 | |
| GET/PUT/DELETE | `/ratings/{movieId}` 🔒 | 1–5 stars |
| GET | `/recommendations` 🔒 | Personal picks from history and My List |
| GET | `/ai/status` | Mode, models, index size |
| POST | `/ai/chat` 🔒 | `{ message, sessionId? }` → reply, references, mode, retrieval trace |
| GET/DELETE | `/ai/sessions`, `/ai/sessions/{id}/messages`, `/ai/sessions/{id}` 🔒 | Owner-checked |
| GET | `/admin/dashboard` 🛡 | |
| GET/POST/PUT/DELETE | `/admin/movies[/{id}]` 🛡 · PATCH `/admin/movies/{id}/featured` 🛡 | |
| POST/DELETE | `/admin/movies/{id}/assets[/{assetId}]` 🛡 | Extra video sources |
| GET/POST/PUT/DELETE | `/admin/genres[/{id}]` 🛡 | Deleting a genre still in use → 409 |
| POST | `/admin/uploads` 🛡 | JPEG/PNG/WebP only (magic bytes checked), ≤ 5 MB |
| GET/PATCH | `/admin/users`, `/admin/users/{id}/role` 🛡 | |
| POST | `/admin/ai/reindex` 🛡 | Rebuild embeddings |
| GET | `/health`, `/actuator/health` | Liveness |

## Database

Flyway migrations live in `backend/src/main/resources/db/migration`.

```mermaid
erDiagram
    USERS ||--|| PROFILES : has
    USERS ||--o{ WATCHLIST_ITEMS : saves
    USERS ||--o{ PLAYBACK_PROGRESS : resumes
    USERS ||--o{ WATCH_HISTORY : logs
    USERS ||--o{ RATINGS : rates
    USERS ||--o{ CHAT_SESSIONS : owns
    CHAT_SESSIONS ||--o{ CHAT_MESSAGES : contains
    MOVIES ||--o{ MOVIE_GENRES : tagged
    GENRES ||--o{ MOVIE_GENRES : groups
    MOVIES ||--o{ VIDEO_ASSETS : renditions
    MOVIES ||--o{ MOVIE_EMBEDDINGS : "RAG chunks"
    MOVIES ||--o{ WATCHLIST_ITEMS : ""
    MOVIES ||--o{ PLAYBACK_PROGRESS : ""
    MOVIES ||--o{ WATCH_HISTORY : ""
    MOVIES ||--o{ RATINGS : ""
    SERIES ||--o{ SEASONS : has
    SEASONS ||--o{ EPISODES : has
    SERIES ||--o{ SERIES_GENRES : tagged
```

- **`V1__schema.sql`:** 18 tables with primary keys, foreign keys with cascades, unique constraints (one watchlist row per user and movie, one rating per user and movie), check constraints, indexes, and created/updated timestamps. `revoked_tokens` stores logged-out JWT IDs.
- **`V2__seed_catalogue.sql`:** 15 genres, 36 movies (with themes, mood and cast for retrieval), 8 series with episodes, and MP4 fallback assets. Flyway applies it exactly once, so restarts never duplicate data.

## Security

- BCrypt password hashing (cost 12); passwords are never stored or logged in plain text.
- Stateless JWT (HMAC-SHA) with issuer check and server-side revocation on logout. The user is re-loaded on every request, so role changes and disabled accounts take effect immediately.
- Public self-registration always creates a `USER`; admin rights are granted only by an admin.
- Admin APIs are protected by both URL rules and method security, with JSON 401/403 responses.
- Playback URLs require authentication and a maturity check, and must be HTTPS on allow-listed hosts or the app's own uploads.
- Uploads are validated by file signature (magic bytes), size-limited, and stored under random names.
- AI answers are grounded: citations to movies that were not retrieved are discarded.

## Testing

```bash
cd backend  && ./mvnw test                 # JUnit 5 + MockMvc on H2 (MySQL mode) with the real Flyway migrations
cd frontend && npx ng test --watch=false   # Vitest + jsdom
```

| Suite | Result | Covers |
|---|---|---|
| Backend | **64 passed, 0 failed** | Authentication (BCrypt, duplicates, validation, 401, logout revocation, no self-promotion), catalogue API (paging, sorting, search, genres, runtime, 404, no playback-URL leak, similar titles), MovieService unit tests, watchlist (CRUD, duplicates, per-user isolation), progress / Continue Watching / completion, admin authorization (401/403/200, CRUD lifecycle with vector-index sync, validation, genre conflicts, spoofed uploads), AI retrieval (revenge, similar-to, runtime filter, happy ending, female protagonist, sci-fi, irrelevant query → empty, kids filter, demo chat, session privacy), grounding against hallucinated IDs, query analysis, chunking, URL allow-list |
| Frontend | **30 passed, 0 failed** | Landing page (sections, static fallback, FAQ, Get Started), AuthService persistence/expiry/logout, interceptor, auth/admin/guest guards and the guest-only root match, MovieService and WatchlistService (optimistic update and rollback), error messages, pipes, pagination, MovieCard, sign-in user flow |

## Known limitations

- **Demo media.** The catalogue lists real films, but playback uses open-licensed Blender films from public HLS test servers. Commercial titles are not streamed, there is no DRM, and the player shows a *DEMO STREAM* badge.
- **Third-party media URLs** are restricted by an allow-list but not proxied or signed. A production system would serve media from its own CDN with signed URLs.
- **Demo-mode retrieval** (no API key) is lexical: it matches shared vocabulary rather than meaning. A Gemini or OpenAI key enables neural embeddings and an LLM.
- **Latency:** Gemini answers take roughly 10 seconds with the chosen model.
- **Vector search** is brute force over an in-memory copy of the MySQL vectors. That is fine for thousands of titles; larger catalogues would use pgvector, Qdrant or similar behind the same `VectorStore` interface.
- One profile per account, no email verification or password reset, and episode progress is not tracked.
- JWTs are kept in `localStorage`; an HttpOnly-cookie session would harden the app against XSS.
- Posters are hot-linked from the TMDB CDN; when it is unreachable, cards and heroes fall back to styled placeholders.

## Demonstration script

About 8 minutes.

1. **Landing.** Open the app signed out and scroll the whole page: preloader, poster wall following the mouse, showreel expanding, Top 10 sliding sideways, AI demo typing itself. Enter an email and press **Get Started**; the registration form opens pre-filled.
2. **Sign in** as `demo@cinemora.dev` → the home page at the same `/` URL: featured hero, Continue Watching, Top Picks for You, Trending.
3. **Search and browse.** Type "nolan" in the navbar (director match), then open **Movies** → Sci-Fi, Top rated, under 2 hours, and page through.
4. **Details.** Open *Interstellar*: themes and mood, rate it 5★, add it to My List, and scroll to "More Like This".
5. **Streaming.** Press **Play**: the HLS stream starts. Show seek, volume, quality, fullscreen and the keyboard shortcuts. Watch ~30 s and go back; Continue Watching updates. Play again: *"Resumed from 0:30"*.
6. **AI Assistant.** Try the suggestions:
   - *"Recommend a movie similar to Interstellar"*: Interstellar is excluded, and related space films appear.
   - *"Recommend an action movie under two hours"*: open the grounding trace to show the runtime filter.
   - A nonsense question: the assistant says nothing in the catalogue matches.
7. **Maturity.** In Profile, set **Kids**, then try *John Wick* → blocked by the server. Set it back to Adult.
8. **Admin.** Sign in as `admin@cinemora.dev` → **Admin**: dashboard stats, then add a movie (upload a poster, set genres, themes and an HLS URL). Ask the AI about its theme to show it was re-indexed. Feature it ⭐ (it appears in the hero), then delete it with the confirmation dialog.
9. **Security.** `GET /api/admin/dashboard` with a viewer token returns **403**, without a token **401**, and movie details JSON contains no playback URL.

## Credits & licensing

- Movie and series images: [The Movie Database (TMDB)](https://www.themoviedb.org/), used for non-commercial educational purposes. *This product uses TMDB images but is not endorsed or certified by TMDB.* Seed synopses are original short summaries.
- Demo video and showreel: *Big Buck Bunny*, *Sintel* and *Tears of Steel* © Blender Foundation ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)), via public test streams from Mux, Unified Streaming, Google Shaka demo assets, test-videos.co.uk and download.blender.org.
- Fonts: Inter, Outfit and Instrument Serif (Google Fonts, SIL Open Font License).
- CINEMORA is an original academic project and is not affiliated with Netflix or any streaming service.

<!-- uc-footer:start -->

---

<p align="center"><a href="../README.md">← All projects</a> · <a href="../../README.md">University Chronicles</a> · Made by <a href="https://github.com/ZoroDev0">Zoro</a></p>

<!-- uc-footer:end -->
