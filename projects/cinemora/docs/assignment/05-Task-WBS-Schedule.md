# Task Breakdown, WBS & Project Schedule
## CINEMORA — Intelligent Movie Streaming & Discovery Platform

**Planning Methodology:** Work Breakdown Structure (WBS), Precedence Network, & Critical Path Method (CPM)  
**Target Academic Schedule:** 14 Weeks (4-member agile student team or equivalent effort baseline)

---

## 1. Work Breakdown Structure (WBS)

```mermaid
flowchart TD
    Root["1.0 CINEMORA Platform"]
    Root --> P1["1.1 Initiation & SRS\n(Week 1–2)"]
    Root --> P2["1.2 Architecture & DB Design\n(Week 2–3)"]
    Root --> P3["1.3 Auth, Security & Profiles\n(Week 4–5)"]
    Root --> P4["1.4 Catalogue, Series & Personalization\n(Week 5–7)"]
    Root --> P5["1.5 Adaptive HLS Player & Progress\n(Week 7–9)"]
    Root --> P6["1.6 RAG AI Movie Assistant\n(Week 8–11)"]
    Root --> P7["1.7 Admin Console & Landing Motion\n(Week 10–12)"]
    Root --> P8["1.8 Testing, Docker & Submission\n(Week 12–14)"]
```

---

## 2. Detailed Task & Dependency Table

| Task ID | WBS Phase | Task Name & Concrete CINEMORA Deliverables | Duration (Days) | Predecessors | Primary Role | Actual Codebase Artifacts |
|---|---|---|---:|---|---|---|
| **T1** | 1.1 | Problem scoping, feature list, and IEEE 830 SRS | 5 | — | System Analyst | `docs/assignment/01-SRS.md` |
| **T2** | 1.1 | COCOMO estimation & Risk Register (RMMM) | 3 | T1 | Project Manager | `03-COCOMO-Estimation.md`, `04-Risk-Analysis.md` |
| **T3** | 1.2 | UML modeling (15 diagrams) & REST API contract | 5 | T1 | Architect | `02-UML-Diagrams-15.md` |
| **T4** | 1.2 | MySQL 8 schema & Flyway seed migrations (18 tables, 36 movies, 8 series) | 5 | T3 | Backend Dev | `V1__schema.sql`, `V2__seed_catalogue.sql` |
| **T5** | 1.3 | Spring Security, BCrypt, JWT service & token revocation | 6 | T4 | Backend Dev | `security/*`, `auth/*`, `user/*` |
| **T6** | 1.3 | User Profiles & server-side Maturity Level enforcement | 4 | T5 | Backend Dev | `profile/*` |
| **T7** | 1.3 | Angular 22 scaffold, core auth guards, interceptor & auth pages | 6 | T5 | Frontend Dev | `core/auth/*`, `auth/*`, `profile/*` |
| **T8** | 1.4 | Movie, Genre & Series CRUD/query APIs (`MovieSpecifications`) | 7 | T4 | Backend Dev | `movie/*`, `genre/*`, `series/*` |
| **T9** | 1.4 | Watchlist, Watch History, Ratings & Recommendations APIs | 6 | T6, T8 | Backend Dev | `watchlist/*`, `history/*`, `rating/*`, `recommendation/*` |
| **T10** | 1.4 | Home, Browse, Search, Movie Details, Series & My List UI | 8 | T7, T8, T9 | Frontend Dev | `home/*`, `movies/*`, `series/*`, `watchlist/*`, `shared/*` |
| **T11** | 1.5 | Authorized streaming endpoint & `StreamUrlPolicy` allow-list | 5 | T6, T8 | Backend Dev | `streaming/*` |
| **T12** | 1.5 | Lazy-loaded `hls.js` player, MP4 failover, shortcuts & progress sync | 7 | T11, T9 | Frontend Dev | `player/*`, `history/*` |
| **T13** | 1.6 | RAG indexing pipeline (`MovieDocumentBuilder`, `TextChunker`, `JpaVectorStore`) | 7 | T8 | AI / Backend Dev | `ai/embedding/*`, `ai/vector/*`, `ai/rag/MovieIndexingService.java` |
| **T14** | 1.6 | `QueryAnalyzer`, `RetrievalService`, `PromptBuilder` & `ChatService.ground()` | 8 | T13, T6 | AI / Backend Dev | `ai/rag/*`, `ai/llm/*`, `ai/chat/*` |
| **T15** | 1.6 | AI Assistant chat UI, session sidebar & grounding trace panel | 5 | T14, T7 | Frontend Dev | `ai-assistant/assistant.page.ts` |
| **T16** | 1.7 | Admin APIs (Dashboard, Movie/Genre/User CRUD, magic-byte uploads, reindex) | 6 | T8, T13 | Backend Dev | `admin/*` |
| **T17** | 1.7 | Admin Console UI & GSAP/Lenis animated public Landing Page | 7 | T16, T10 | Frontend Dev | `admin/*`, `landing/*` |
| **T18** | 1.8 | Automated test suites (64 JUnit 5/MockMvc + 30 Vitest specs) | 6 | T12, T15, T17 | QA / All Devs | `backend/src/test/*`, `frontend/src/**/*.spec.ts` |
| **T19** | 1.8 | Multi-stage Dockerfiles, Nginx proxy template & Docker Compose | 4 | T18 | DevOps / Backend | `Dockerfile`, `nginx.conf`, `docker-compose.yml` |
| **T20** | 1.8 | Final Project Report, screenshots, demo walkthrough & sign-off | 4 | T19 | All Members | `README.md`, `06-Project-Report.md` |

---

## 3. Critical Path Method (CPM) Analysis

Tracing the longest dependent sequence through the task network:

- **Critical Path:** `T1 (5d)` → `T3 (5d)` → `T4 (5d)` → `T8 (7d)` → `T13 (7d)` → `T14 (8d)` → `T15 (5d)` → `T18 (6d)` → `T19 (4d)` → `T20 (4d)`
- **Total Critical Path Duration:** $5 + 5 + 5 + 7 + 7 + 8 + 5 + 6 + 4 + 4 = \mathbf{56\text{ working days}}$ (~11.2 workweeks, buffered to **14 calendar weeks** including academic reviews and exams).
- **Zero-Slack Tasks:** All tasks on the RAG AI & Core Catalogue path (`T1, T3, T4, T8, T13, T14, T15, T18, T19, T20`). Any delay in these directly shifts the final delivery date.
- **Parallelizable Paths (Positive Slack):**
  - Auth & Profile (`T5 → T6 → T7`) runs in parallel with Catalogue (`T8`).
  - HLS Streaming (`T11 → T12`) runs in parallel with RAG AI (`T13 → T14 → T15`).
  - Admin & Landing (`T16 → T17`) overlaps with RAG Chat UI (`T15`).

---

## 4. Project Timeline & Milestones

```mermaid
flowchart LR
    M1["M1: SRS & Design Freeze\n(End of Week 3)\nT1–T4 Complete"]
    M2["M2: Auth & Core Catalogue\n(End of Week 7)\nT5–T10 Complete"]
    M3["M3: Streaming & RAG Engine\n(End of Week 11)\nT11–T15 Complete"]
    M4["M4: Admin & Landing Motion\n(End of Week 12)\nT16–T17 Complete"]
    M5["M5: 94 Tests & Docker Release\n(End of Week 14)\nT18–T20 Complete"]

    M1 --> M2 --> M3 --> M4 --> M5
```

| Milestone | Target Week | Exit Criteria (Verification Gate) |
|---|---|---|
| **M1: Design Freeze** | Week 3 | SRS approved, 15 UML diagrams complete, Flyway `V1` & `V2` boot cleanly on MySQL 8 & H2. |
| **M2: Core Platform Ready** | Week 7 | Users register/login/logout, browse 36 movies & 8 series, manage My List and ratings. |
| **M3: Streaming & AI Complete** | Week 11 | HLS playback resumes progress; AI assistant passes grounding, filter, and fallback checks. |
| **M4: Feature Complete** | Week 12 | Admin CRUD + magic-byte upload + auto RAG re-index working; GSAP landing page verified. |
| **M5: Release & Handover** | Week 14 | 64 backend + 30 frontend tests passing (94/94); `docker compose up -d --build` verified. |

---

## 5. Team Roles & Responsibility Matrix (RACI)

| Workstream | Project Manager / Analyst | Backend / AI Engineer | Frontend Engineer | QA / DevOps Engineer |
|---|---|---|---|---|
| SRS, COCOMO, Risk & Report | **A / R** | C | C | I |
| DB Schema, Security, REST APIs | I | **A / R** | C | C |
| RAG AI Pipeline & Grounding | I | **A / R** | I | C |
| Angular SPA, HLS Player, GSAP Landing | I | C | **A / R** | C |
| Automated Tests (94 Specs) & Docker | I | R | R | **A / R** |

*(R = Responsible, A = Accountable, C = Consulted, I = Informed)*
