# CINEMORA: Intelligent Movie Streaming Platform

CINEMORA is a Netflix-inspired streaming and discovery platform built with **Angular 22**, **Spring Boot 3.5 (Java 21)**, **MySQL 8** and **Spring AI** with a **Retrieval-Augmented Generation (RAG)** movie assistant.

Users browse a cinematic catalogue, watch HLS/MP4 streams that resume where they left off, keep a personal list, and ask an AI assistant for recommendations. The assistant only recommends movies that exist in the database. Admins manage movies, genres, artwork, video sources and users from a protected console.

---

## Contents

1. [Features](#features)
2. [Architecture](#architecture)
3. [Quick start (Docker)](#quick-start-docker)
4. [Local development](#local-development)
5. [Configuration](#configuration)
6. [AI / RAG pipeline](#ai--rag-pipeline)
7. [REST API](#rest-api)
8. [Database](#database)
9. [Testing](#testing)
10. [Known limitations](#known-limitations)
11. [Demonstration script](#demonstration-script)
12. [Credits & licensing](#credits--licensing)

---

## Features

| Area | What is implemented |
|---|---|
| **Landing page** | Public home page at `/` for signed-out visitors (members see the streaming home at the same URL) with GSAP + Lenis motion: preloader and curtain reveal, 3D pointer-reactive poster wall, masked headline reveal, velocity-skewed genre marquee, scroll-expanding showreel (Sintel, CC BY), word-by-word manifesto, pinned horizontal Top 10, stacking feature cards, pinned AI demo that types itself, live stat counters, FAQ, and a giant wordmark finale. Honours `prefers-reduced-motion`; the animation code is lazy-loaded (≈54 kB gzip) only on this page |
| **Home** | Rotating featured hero (Play / More Info / My List), plus rows for Continue Watching, Top Picks for You, Trending (ranked), Popular, Action, Sci-Fi, Recently Added, Animated, and a Series row |
| **Catalogue** | Paging, sorting (popularity, rating, year, newest, A–Z, runtime), genre chips, runtime filter, search across title, director, cast and themes |
| **Movie details** | Backdrop hero, metadata, genres, cast and crew, themes and mood, Play/Resume, Trailer, My List, 1–5 star rating, "More Like This" (embedding similarity) |
| **Series** | Series list, spotlight, season/episode browser, episode playback |
| **Player** | HLS via hls.js (lazy-loaded), native HLS on Safari, MP4 fallback with automatic failover between sources, play/pause, ±10 s, seek bar with buffer and hover time, volume/mute, fullscreen, quality selector, keyboard shortcuts, resume, progress saving (also on tab close) |
| **My List / History** | Server-side per-user watchlist (no duplicates), viewing log, Continue Watching with progress, completion at 95% |
| **Auth** | Register, login, logout (token revocation), JWT, BCrypt (cost 12), USER/ADMIN roles, route guards and HTTP interceptor |
| **Profiles** | Display name, avatar colour, maturity level (KIDS/TEEN/ADULT), enforced on streaming and AI retrieval |
| **AI Assistant** | RAG chat with persistent sessions, movie reference cards, a visible retrieval trace, and a labelled demo fallback |
| **Admin** | Dashboard (users, movies, plays, popular titles, genre distribution, AI index status), movie create/edit/delete with validation, image upload, video sources, featured toggle, genre management, user role management, confirmation dialogs |

## Architecture

```
Angular SPA ── /api ──► Spring Boot (Controller → Service → Repository) ──► MySQL 8 (Flyway)
   │                         │
   │ hls.js                  ├─ Spring Security + JWT filter (stateless)
   ▼                         ├─ StreamingService (auth + maturity + host allow-list)
Public HLS/MP4 demo media    └─ AI module: Embedding → VectorStore → Retrieval → Prompt → Spring AI LLM
```

**Backend** (`backend/src/main/java/com/cinemora`): `auth`, `user`, `profile`, `movie`, `genre`, `series`, `streaming`, `watchlist`, `history`, `rating`, `recommendation`, `ai` (`embedding`, `vector`, `rag`, `llm`, `chat`), `admin`, `security`, `common`, `config`.
Controllers only translate HTTP. Business rules live in services, and entities never leave the service layer (all responses are DTO records). Errors use one JSON shape: `{timestamp,status,error,message,path,fieldErrors}`.

**Frontend** (`frontend/src/app`): `core` (models, auth service/guards/interceptor, API services), `shared` (Navbar, MovieCard, MovieCarousel, HeroBanner, Pagination, Loading/Empty/Error states, ConfirmDialog, Toasts, icons, pipes), and lazy-loaded feature folders: `auth`, `home`, `movies`, `series`, `player` (VideoPlayer), `watchlist`, `history`, `ai-assistant`, `profile`, `admin`. All components are standalone and use signals.

## Quick start (Docker)

Requirements: Docker Desktop.

> Ports used: **8088** (web), **8090** (API), **3307** (MySQL). They were chosen to avoid ports commonly taken by other projects (8080, 8081, 3306, 4200). Change them in `.env` if needed.

```bash
cp .env.example .env
# Edit .env: set DB_PASSWORD, MYSQL_ROOT_PASSWORD, and JWT_SECRET (openssl rand -base64 64).
# Optionally set AI_API_KEY to enable the LLM.
docker compose up -d --build
```

| Service | URL |
|---|---|
| Web app | http://localhost:8088 |
| API | http://localhost:8090/api/health |
| MySQL | localhost:3307 (database `cinemora`) |

With `DEMO_SEED_USERS=true`, the backend creates the demo admin and viewer from `DEMO_ADMIN_*` and `DEMO_USER_*` on first start. Accounts that already exist are never modified.

Stop: `docker compose down` (add `-v` to also delete the database and uploads).

## Local development

Requirements: Java 21, Node 20+ (tested with Node 24), and MySQL 8 (or Docker for MySQL only).

**1. Start MySQL**

```bash
docker compose up -d mysql          # uses DB_USERNAME / DB_PASSWORD from .env
# or, with a local MySQL server:
#   CREATE DATABASE cinemora; CREATE USER 'cinemora'@'%' IDENTIFIED BY '...'; GRANT ALL ON cinemora.* TO 'cinemora'@'%';
```

**2. Run Spring Boot** (the Maven wrapper downloads Maven automatically)

```bash
cd backend
# The dev profile is the default: dev JWT key and demo users are pre-configured.
DB_PASSWORD=<your db password> ./mvnw spring-boot:run          # Windows: set DB_PASSWORD=... && mvnw.cmd spring-boot:run
```

Flyway creates the schema and seeds the catalogue on first start. The RAG index is built automatically (`RAG index ready ...` in the log).

Dev-profile demo accounts (development only):

| Role | Email | Password |
|---|---|---|
| Admin | `admin@cinemora.dev` | `Admin@12345` |
| Viewer | `demo@cinemora.dev` | `Demo@12345` |

**3. Run Angular**

```bash
cd frontend
npm install
npm start            # http://localhost:4300; /api and /uploads are proxied to :8090 (proxy.conf.json)
```

## Configuration

All settings come from environment variables (see `.env.example` and `backend/src/main/resources/application*.yml`).

| Variable | Purpose |
|---|---|
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | MySQL connection |
| `JWT_SECRET` | Base64 HMAC key (≥ 32 bytes). Required outside the dev profile; the app refuses to start without it |
| `JWT_EXPIRATION_MINUTES` | Token lifetime (default 720) |
| `CORS_ALLOWED_ORIGINS` | Comma-separated origins |
| `STREAMING_ALLOWED_HOSTS` | Hosts whose media URLs may be handed to players |
| `DEMO_SEED_USERS` + `DEMO_*` | Optional one-time demo account creation |
| `AI_API_KEY`, `AI_BASE_URL`, `AI_*_PATH`, `AI_CHAT_MODEL`, `AI_EMBEDDING_MODEL` | OpenAI or any OpenAI-compatible provider. Verified with Google Gemini (`gemini-3.5-flash-lite` + `gemini-embedding-001`); see `.env.example` |
| `AI_MIN_RELEVANCE` | Retrieval relevance threshold; `0` = automatic per embedding model (0.53 for Gemini, 0.25 for OpenAI) |
| `SPRING_PROFILES_ACTIVE` | `dev` (default) or `prod` |

## AI / RAG pipeline

```
Movie metadata → Text preparation → Chunking → Embedding → Vector storage
User question → Query analysis → Semantic retrieval (+ hard filters) → Context construction → LLM → Citation validation → Response + movie cards
```

| Step | Class |
|---|---|
| Text preparation | `ai.rag.MovieDocumentBuilder`: title, year, genres, synopsis, themes, mood, director, cast, language, runtime label, rating |
| Chunking | `ai.rag.TextChunker`: sentence-aligned, overlapping chunks, each prefixed with the title line; one story chunk plus one profile chunk per movie |
| Embedding | `ai.embedding.EmbeddingService`: `SpringAiEmbeddingService` (Spring AI `OpenAiEmbeddingModel`) or the offline `LocalHashingEmbeddingService` |
| Vector storage | `ai.vector.VectorStore` → `JpaVectorStore`: vectors persisted in MySQL `movie_embeddings` (float32 BLOB), cosine search over an in-memory index; content hashes skip re-embedding unchanged movies |
| Query analysis | `ai.rag.QueryAnalyzer`: runtime limits ("under two hours"), decades and years, family-friendly, "similar to *Title*", genre mentions |
| Retrieval | `ai.rag.RetrievalService`: blends the query embedding with the reference movie's centroid, applies hard filters plus the profile's maturity level, aggregates chunk scores per movie, applies a relevance threshold, and returns only catalogue rows |
| Prompt | `ai.rag.PromptBuilder`: strict grounding rules and a numbered context with movie IDs |
| LLM | `ai.llm.SpringAiLlmService` (Spring AI `OpenAiChatModel`) with conversation history |
| Grounding | `ai.chat.ChatService.ground()`: keeps only `[[movie:ID]]` citations that were actually retrieved and strips the markers |
| Persistence | `chat_sessions` and `chat_messages` (owner-checked) |

Indexing runs at startup and automatically after every admin create, update or delete (transactional event). Admins can force a rebuild from the dashboard.

**Without an API key**, the app still boots and the assistant runs in **demo mode**:

- Retrieval uses a deterministic *lexical* hashing embedding (shared normalisation, stemming and synonyms), not a neural model.
- Answers are assembled from a template and start with *"Demo mode: no language model is configured…"*.
- The UI shows a **DEMO MODE** badge, and each message carries `mode: DEMO_FALLBACK`.

If a key is configured but the provider call fails, replies are marked `LLM_ERROR_FALLBACK`. Neither mode is presented as an AI-written answer. When nothing in the catalogue clears the relevance threshold, the assistant says so instead of guessing.

## REST API

All endpoints are under `/api`. 🔒 = JWT required, 🛡 = ADMIN only (enforced by the URL rule *and* `@PreAuthorize`).

| Method | Endpoint | Notes |
|---|---|---|
| POST | `/auth/register`, `/auth/login` | Returns `{token, expiresAt, user}` |
| POST | `/auth/logout` 🔒 | Revokes the current token |
| GET | `/auth/me` 🔒 · GET/PUT `/profile` 🔒 | Current user and profile |
| GET | `/movies?q&genre&genreId&year&maxDuration&page&size&sort` | Paged catalogue |
| GET | `/movies/{id}`, `/movies/{id}/similar` | Details never include the playback URL |
| GET | `/movies/featured`, `/trending`, `/popular`, `/recent`, `/search?q`, `/genre/{genreId}` | |
| GET | `/genres`, `/series`, `/series/{id}` | |
| GET | `/stream/movies/{id}` 🔒, `/stream/movies/{id}/trailer` 🔒, `/stream/episodes/{id}` 🔒 | Authorised playback info (sources, resume position) |
| GET/POST/DELETE | `/watchlist`, `/watchlist/ids`, `/watchlist/{movieId}` 🔒 | Idempotent add |
| GET/DELETE | `/history` 🔒 · POST `/history/progress` 🔒 · GET/DELETE `/history/continue-watching[/{movieId}]` 🔒 | |
| GET/PUT/DELETE | `/ratings/{movieId}` 🔒 | 1–5 stars |
| GET | `/recommendations` 🔒 | Personal picks from history and My List |
| GET | `/ai/status` | Mode, models, index size |
| POST | `/ai/chat` 🔒 | `{message, sessionId?}` → reply, references, mode, retrieval trace |
| GET/DELETE | `/ai/sessions`, `/ai/sessions/{id}/messages`, `/ai/sessions/{id}` 🔒 | |
| GET | `/admin/dashboard` 🛡 | |
| GET/POST/PUT/DELETE | `/admin/movies[/{id}]` 🛡 · PATCH `/admin/movies/{id}/featured` 🛡 | |
| POST/DELETE | `/admin/movies/{id}/assets[/{assetId}]` 🛡 | Video sources |
| GET/POST/PUT/DELETE | `/admin/genres[/{id}]` 🛡 | Deleting a genre still in use → 409 |
| POST | `/admin/uploads` 🛡 | JPEG/PNG/WebP only (magic bytes checked), ≤ 5 MB |
| GET/PATCH | `/admin/users`, `/admin/users/{id}/role` 🛡 | |
| POST | `/admin/ai/reindex` 🛡 | |

## Database

Flyway migrations live in `backend/src/main/resources/db/migration`:

- `V1__schema.sql`: `users`, `profiles`, `revoked_tokens`, `genres`, `movies`, `movie_genres`, `video_assets`, `series`, `series_genres`, `seasons`, `episodes`, `watchlist_items`, `playback_progress`, `watch_history`, `ratings`, `chat_sessions`, `chat_messages`, `movie_embeddings`. All tables have primary keys, foreign keys with cascades, unique constraints (e.g. one watchlist row per user and movie), check constraints, indexes, and created/updated timestamps.
- `V2__seed_catalogue.sql`: 15 genres, 36 movies, 8 series with episodes, and MP4 fallback assets. Flyway applies it exactly once, so restarts never duplicate data.

Hibernate runs with `ddl-auto: none`; Flyway owns the schema.

## Testing

```bash
cd backend  && ./mvnw test                  # JUnit 5 + MockMvc on H2 (MySQL mode) with the real Flyway migrations
cd frontend && npx ng test --watch=false    # Vitest + jsdom
```

Results from the last run in this environment:

| Suite | Result |
|---|---|
| Backend | **64 tests, 0 failures**: auth (BCrypt, duplicates, validation, 401, logout revocation, no self-promotion to admin), movie API (paging, sorting, search, genre, runtime, 404, no playback URL leak, similar, streaming auth), MovieService unit tests, watchlist (CRUD, duplicates, per-user isolation), progress/Continue Watching/completion, admin authorization (401/403/200, CRUD lifecycle + vector index sync, validation, genre conflicts, upload spoofing), AI retrieval (revenge, similar-to, runtime filter, happy ending, female protagonist, sci-fi, irrelevant query → empty, kids filter, demo-mode chat, session privacy), grounding against hallucinated IDs, query analysis, chunking, URL allow-list |
| Frontend | **30 tests, 0 failures**: landing page (sections, static fallback, FAQ, Get Started), AuthService persistence/expiry/logout, interceptor (token attach, 401 handling), auth/admin/guest guards, MovieService/WatchlistService (optimistic update and rollback), error messages, pipes, pagination, MovieCard component, sign-in user flow |

## Known limitations

- **Demo media.** The catalogue lists real films, but playback uses open-licensed Blender films from public HLS test servers. Commercial titles are not streamed, and there is no DRM. The player shows a *DEMO STREAM* badge.
- **Third-party URLs.** The streaming service restricts URLs to an allow-list and requires authentication and maturity checks, but it does not proxy or sign third-party media. A production system would serve media from its own CDN with signed URLs.
- **Demo-mode retrieval** is lexical, so it matches shared vocabulary (themes, moods, genres, people) rather than deeper meaning. Configure `AI_API_KEY` for neural embeddings and an LLM. Switching models triggers automatic re-embedding.
- **Vector search** is brute force over an in-memory copy of the MySQL vectors. That is fine for thousands of titles; larger catalogues would use pgvector, Qdrant or a similar vector database behind the same `VectorStore` interface.
- **Single profile per account** (no multi-profile switching). There are no email verification or password reset flows.
- **JWT in `localStorage`** keeps the SPA simple; an HttpOnly-cookie session would harden it against XSS.
- **Episode progress** is not tracked (movie progress is).
- **Poster images** are hot-linked from the TMDB CDN; if that is unreachable, cards and heroes fall back to styled placeholders.

## Demonstration script

About 8 minutes; start with `docker compose up -d --build` or the local-dev steps.

1. **Sign in.** Open the app: the poster-wall login appears. Register a new account to show validation (weak password, mismatched confirmation), or sign in as `demo@cinemora.dev`.
2. **Home.** Show the rotating hero (Play / More Info / +), then scroll through Trending (ranked), Popular, Action, Sci-Fi, Recently Added and Series. Hover a card for quick actions.
3. **Search and browse.** Type "nolan" in the navbar search; results match on director. Open **Movies**, filter Sci-Fi, sort by Top rated, limit to under 2 hours, and page through.
4. **Details.** Open *Interstellar*: backdrop, metadata, themes and mood, rate it 5★, add it to My List, and scroll to "More Like This".
5. **Streaming.** Press **Play**: HLS starts (the badge shows HLS). Demonstrate seek, volume, quality, fullscreen and the keyboard (space, ←/→). Watch ~30 s and go back. The home page now shows **Continue Watching** with a progress bar. Press Play again: *"Resumed from 0:30"*.
6. **AI Assistant.** Click the suggestions:
   - *Recommend a movie similar to Interstellar*: Interstellar is excluded, and space/sci-fi titles appear.
   - *Recommend an action movie under two hours*: every result is ≤ 120 min (open the grounding trace to show the filter).
   - *Zxqv plumbing invoice*: the assistant says no catalogue movie matches.

   Point out the DEMO MODE badge (or the LLM badge if a key is set), the reference cards, and that sessions persist in the sidebar.
7. **Maturity controls.** In Profile, set **Kids**, then try to play *John Wick* → "not available on a KIDS profile". Set it back to Adult.
8. **Admin.** Sign out and sign in as `admin@cinemora.dev` → **Admin**: dashboard stats, popular titles, AI index. Add a movie (upload a poster, set genres, themes and an HLS URL), save it, and immediately ask the AI about its theme to show it was re-indexed. Feature it ⭐ and it appears in the home hero. Delete it (confirmation dialog). Promote a user under **Users**.
9. **Security.** Show that `GET /api/admin/dashboard` with a viewer's token returns **403** and without a token **401**, and that the movie detail JSON contains no playback URL.

## Credits & licensing

- Movie and series images: [The Movie Database (TMDB)](https://www.themoviedb.org/), used for non-commercial educational purposes. *This product uses the TMDB API but is not endorsed or certified by TMDB.* Synopses in the seed data are original short summaries.
- Demo video: *Big Buck Bunny*, *Sintel*, *Tears of Steel* © Blender Foundation (CC BY 3.0), via public test streams from Mux, Unified Streaming, Google Shaka demo assets and test-videos.co.uk.
- CINEMORA is an original academic project and is not affiliated with Netflix.
