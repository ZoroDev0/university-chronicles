# UML Diagrams Collection (Total: 15 Diagrams)
## CINEMORA — Intelligent Movie Streaming & Discovery Platform

**Notation:** UML 2.5 (rendered via Mermaid)  
**Source:** Verified CINEMORA Codebase (`com.cinemora.*` & Angular `src/app/*`)

---

## Index of All 15 UML Diagrams

| # | Diagram Type | Title |
|---|---|---|
| **01** | Package Diagram (System) | High-Level System Architecture Package Diagram |
| **02** | Package Diagram (Backend) | Backend Spring Boot Domain Packages (`com.cinemora.*`) |
| **03** | Package Diagram (AI/RAG) | AI & RAG Subsystem Internal Package Diagram |
| **04** | Package Diagram (Frontend) | Frontend Angular 22 Feature Modules Package Diagram |
| **05** | Package Diagram (Layered) | Cross-Tier Clean Layering & Dependency Package Diagram |
| **06** | Use Case Diagram | System Actors & Functional Use Cases |
| **07** | Class Diagram (Domain) | Core Domain Entities & Relationships |
| **08** | Class Diagram (Services) | Backend Service Layer & RAG Pipeline Classes |
| **09** | ER / Data Model Diagram | MySQL 8 Relational Database Schema (18 Tables) |
| **10** | Sequence Diagram | User Authentication, JWT Validation & Token Revocation |
| **11** | Sequence Diagram | Authorized HLS Video Streaming & Progress Resume |
| **12** | Sequence Diagram | RAG AI Assistant Query, Retrieval & Citation Grounding |
| **13** | Activity Diagram | Admin Movie Creation, Upload Validation & Auto RAG Re-Indexing |
| **14** | State Machine Diagram | Adaptive Video Player & Playback Progress Lifecycle |
| **15** | Deployment & Component Diagram | Docker Compose Multi-Container Production Topology |

---

## Diagram 01: High-Level System Architecture Package Diagram

Shows the top-level logical subsystems of CINEMORA and their inter-package dependencies.

```mermaid
flowchart TB
    subgraph ClientTier["<<package>> Client Tier (Browser)"]
        FE["<<package>> frontend.spa\nAngular 22 + Signals + GSAP"]
        Player["<<package>> media.player\nhls.js + HTML5 Video"]
    end

    subgraph ProxyTier["<<package>> Edge / Proxy Tier"]
        Nginx["<<package>> nginx.gateway\nStatic SPA + /api & /uploads Proxy"]
    end

    subgraph AppTier["<<package>> Application Tier (Spring Boot 3.5)"]
        Sec["<<package>> com.cinemora.security\nJWT Filter + RBAC"]
        Domain["<<package>> com.cinemora.domain\nMovies, Series, Watchlist, History, Admin"]
        AI["<<package>> com.cinemora.ai\nRAG + Vector Store + Spring AI"]
    end

    subgraph DataTier["<<package>> Data & External Services"]
        DB["<<package>> mysql8.schema\n18 Flyway Tables"]
        Uploads["<<package>> storage.uploads\nVerified Artwork Volume"]
        LLM["<<package>> external.llm\nGemini / OpenAI API"]
        CDN["<<package>> external.cdn\nTMDB Posters + Allow-listed HLS/MP4"]
    end

    FE -->|"HTTP/JSON"| Nginx
    Nginx -->|"Reverse Proxy"| Sec
    Sec --> Domain
    Domain --> AI
    Domain --> DB
    Domain --> Uploads
    AI --> DB
    AI -.->|"HTTPS REST"| LLM
    FE -.->|"Images"| CDN
    Player -.->|"Authorized Streams"| CDN
```

---

## Diagram 02: Backend Spring Boot Domain Package Diagram (`com.cinemora.*`)

Maps all 16 top-level backend packages in `backend/src/main/java/com/cinemora/` and their dependencies.

```mermaid
flowchart LR
    subgraph Entry["<<package>> com.cinemora"]
        App["CinemoraApplication"]
    end

    subgraph CrossCutting["<<package>> Cross-Cutting"]
        Common["<<package>> common\nApiError, Auditable,\nGlobalExceptionHandler, PageResponse"]
        Config["<<package>> config\nCinemoraProperties, WebConfig"]
        Security["<<package>> security\nSecurityConfig, JwtService,\nJwtAuthenticationFilter, TokenRevocationService"]
    end

    subgraph Identity["<<package>> Identity & Access"]
        Auth["<<package>> auth\nAuthController, AuthService,\nDemoUserInitializer"]
        User["<<package>> user\nUser, Role, UserRepository"]
        Profile["<<package>> profile\nProfile, MaturityLevel, ProfileService"]
    end

    subgraph Catalogue["<<package>> Catalogue & Media"]
        Movie["<<package>> movie\nMovie, MovieService,\nMovieSpecifications, MovieChangedEvent"]
        Genre["<<package>> genre\nGenre, GenreService"]
        Series["<<package>> series\nSeries, Season, Episode, SeriesService"]
        Streaming["<<package>> streaming\nStreamingService, StreamUrlPolicy,\nVideoAsset"]
    end

    subgraph Engagement["<<package>> User Engagement"]
        Watchlist["<<package>> watchlist\nWatchlistService, WatchlistItem"]
        History["<<package>> history\nHistoryService, PlaybackProgress,\nWatchHistoryEntry"]
        Rating["<<package>> rating\nRatingService, Rating"]
        Rec["<<package>> recommendation\nRecommendationService"]
    end

    subgraph Intelligence["<<package>> Intelligence & Ops"]
        AI["<<package>> ai\nchat, rag, embedding, vector, llm"]
        Admin["<<package>> admin\nAdminService, MovieAdminService,\nUploadService"]
    end

    Auth --> Security
    Auth --> User
    Auth --> Profile
    Security --> User
    Movie --> Genre
    Series --> Genre
    Streaming --> Movie
    Streaming --> Series
    Streaming --> Profile
    Streaming --> History
    Watchlist --> Movie
    History --> Movie
    Rating --> Movie
    Rec --> Movie
    Rec --> Watchlist
    Rec --> History
    AI --> Movie
    AI --> Profile
    Admin --> Movie
    Admin --> Genre
    Admin --> User
    Admin --> AI
    Admin --> Streaming
    DomainDep["All Packages"] -.-> Common
    DomainDep -.-> Config
```

---

## Diagram 03: AI / RAG Subsystem Internal Package Diagram (`com.cinemora.ai.*`)

Details the 5 sub-packages inside `com.cinemora.ai` powering grounded semantic movie search.

```mermaid
flowchart TB
    subgraph AiRoot["<<package>> com.cinemora.ai"]
        AiConfig["AiConfig\n(Provider & Model Wiring)"]

        subgraph ChatPkg["<<package>> ai.chat"]
            AiCtrl["AiController"]
            ChatSvc["ChatService\n(Orchestration & Grounding)"]
            ChatEnt["ChatSession, ChatMessage"]
            ChatRepo["ChatSessionRepository\nChatMessageRepository"]
            ChatDto["ChatDtos"]
        end

        subgraph RagPkg["<<package>> ai.rag"]
            DocBuilder["MovieDocumentBuilder"]
            Chunker["TextChunker"]
            Indexer["MovieIndexingService\n(@EventListener MovieChangedEvent)"]
            Analyzer["QueryAnalyzer & QueryConstraints"]
            Retriever["RetrievalService"]
            Prompt["PromptBuilder"]
        end

        subgraph EmbPkg["<<package>> ai.embedding"]
            EmbIface["<<interface>> EmbeddingService"]
            SpringEmb["SpringAiEmbeddingService"]
            LocalEmb["LocalHashingEmbeddingService"]
            Norm["TextNormalizer & VectorMath"]
        end

        subgraph VecPkg["<<package>> ai.vector"]
            VecIface["<<interface>> VectorStore"]
            JpaVec["JpaVectorStore\n(MySQL + In-Memory Cosine Index)"]
            VecEnt["MovieEmbedding & Repository"]
        end

        subgraph LlmPkg["<<package>> ai.llm"]
            LlmIface["<<interface>> LlmService"]
            SpringLlm["SpringAiLlmService"]
            DisabledLlm["DisabledLlmService"]
        end
    end

    AiCtrl --> ChatSvc
    ChatSvc --> ChatRepo
    ChatSvc --> Retriever
    ChatSvc --> Prompt
    ChatSvc --> LlmIface

    Indexer --> DocBuilder
    Indexer --> Chunker
    Indexer --> EmbIface
    Indexer --> VecIface

    Retriever --> Analyzer
    Retriever --> EmbIface
    Retriever --> VecIface

    SpringEmb -.->|implements| EmbIface
    LocalEmb -.->|implements| EmbIface
    LocalEmb --> Norm
    JpaVec -.->|implements| VecIface
    JpaVec --> VecEnt
    JpaVec --> Norm
    SpringLlm -.->|implements| LlmIface
    DisabledLlm -.->|implements| LlmIface
    AiConfig -.->|configures| EmbIface
    AiConfig -.->|configures| LlmIface
```

---

## Diagram 04: Frontend Angular 22 Feature Modules Package Diagram (`frontend/src/app/*`)

Shows all 14 Angular feature/core packages and their routing/service dependencies.

```mermaid
flowchart TB
    subgraph AppRoot["<<package>> app.root"]
        App["app.ts / app.config.ts / app.routes.ts"]
    end

    subgraph CorePkg["<<package>> core"]
        CoreAuth["<<package>> core.auth\nAuthService, authGuard,\nadminGuard, guestGuard, authInterceptor"]
        CoreSvc["<<package>> core.services\nMovieService, WatchlistService,\nHistoryService, CatalogServices, UiServices"]
        Models["models.ts"]
    end

    subgraph SharedPkg["<<package>> shared"]
        SharedUI["Navbar, Footer, HeroBanner,\nMovieCard, MovieCarousel,\nPagination, Overlays, States, Pipes, Icon"]
    end

    subgraph PublicPages["<<package>> Public Modules"]
        Landing["<<package>> landing\nLandingPage, landing.motion (GSAP+Lenis)"]
        AuthPages["<<package>> auth\nLoginPage, RegisterPage, AuthShell"]
    end

    subgraph MemberPages["<<package>> Member Streaming Modules"]
        Home["<<package>> home\nHomePage"]
        Movies["<<package>> movies\nMoviesPage, MovieDetailsPage, SearchPage"]
        Series["<<package>> series\nSeriesPage, SeriesDetailsPage"]
        Player["<<package>> player\nPlayerPage, VideoPlayerComponent (hls.js)"]
        Watchlist["<<package>> watchlist\nMyListPage"]
        History["<<package>> history\nHistoryPage"]
        Assistant["<<package>> ai-assistant\nAssistantPage"]
        Profile["<<package>> profile\nProfilePage"]
    end

    subgraph AdminPages["<<package>> admin"]
        AdminMod["AdminLayout, admin.routes,\nDashboardPage, MoviesAdminPage,\nMovieFormPage, GenresAdminPage, UsersAdminPage"]
    end

    App --> CoreAuth
    App --> Landing
    App --> AuthPages
    App --> MemberPages
    App --> AdminMod

    MemberPages --> CoreSvc
    MemberPages --> SharedUI
    AdminMod --> CoreSvc
    AdminMod --> SharedUI
    AuthPages --> CoreAuth
    CoreSvc --> Models
    CoreAuth --> Models
```

---

## Diagram 05: Cross-Tier Clean Layering Package Diagram

Illustrates strict architectural boundaries enforced across Presentation, Web/API, Service, Domain, and Persistence packages.

```mermaid
flowchart TB
    subgraph L1["<<package>> Layer 1: Presentation (Angular 22)"]
        Pages["Feature Pages (Signals)"]
        Components["Shared UI Components"]
        HttpClient["Angular HttpClient + AuthInterceptor"]
    end

    subgraph L2["<<package>> Layer 2: Web & Security (Spring Web + Security)"]
        Filter["JwtAuthenticationFilter"]
        Controllers["REST Controllers (*Controller)"]
        DTOs["Immutable DTO Records"]
        ExHandler["GlobalExceptionHandler"]
    end

    subgraph L3["<<package>> Layer 3: Business Logic & AI (Spring Services)"]
        Services["Domain Services (*Service)"]
        RagPipeline["RAG Pipeline (Retrieval, Prompt, Grounding)"]
        Policies["StreamUrlPolicy & Maturity Enforcement"]
    end

    subgraph L4["<<package>> Layer 4: Persistence (Spring Data JPA + Flyway)"]
        Repos["JPA Repositories (*Repository)"]
        Entities["JPA Entities (@Entity)"]
        Flyway["Flyway Migrations (V1, V2)"]
    end

    Pages --> Components
    Pages --> HttpClient
    HttpClient --> Filter
    Filter --> Controllers
    Controllers --> DTOs
    Controllers --> Services
    Controllers -.-> ExHandler
    Services --> RagPipeline
    Services --> Policies
    Services --> Repos
    Repos --> Entities
    Flyway --> Entities
```

---

## Diagram 06: Use Case Diagram

Captures all system actors and their interactions with CINEMORA features.

```mermaid
flowchart LR
    Guest(["Actor: Guest Visitor"])
    Viewer(["Actor: Viewer (USER)"])
    Admin(["Actor: Administrator (ADMIN)"])
    LLM(["External Actor: Gemini / OpenAI API"])

    subgraph System["CINEMORA Streaming & AI Discovery Platform"]
        UC1["View Animated Landing Page"]
        UC2["Register / Login / Logout"]
        UC3["Browse & Filter Movies / Series"]
        UC4["Search by Title, Director, Cast, Themes"]
        UC5["Stream Adaptive HLS / MP4 Video"]
        UC6["Resume Playback & Track History"]
        UC7["Manage Personal Watchlist (My List)"]
        UC8["Rate Movies (1–5 Stars)"]
        UC9["Update Profile & Maturity Level"]
        UC10["Ask RAG AI Movie Assistant"]
        UC11["Inspect Grounding & Retrieval Trace"]
        UC12["View Admin Dashboard Analytics"]
        UC13["CRUD Movies, Genres & Video Assets"]
        UC14["Upload Verified Poster/Backdrop Artwork"]
        UC15["Manage User Roles (USER/ADMIN)"]
        UC16["Trigger AI Vector Re-Indexing"]
    end

    Guest --> UC1
    Guest --> UC2

    Viewer --> UC2
    Viewer --> UC3
    Viewer --> UC4
    Viewer --> UC5
    Viewer --> UC6
    Viewer --> UC7
    Viewer --> UC8
    Viewer --> UC9
    Viewer --> UC10
    Viewer --> UC11

    Admin --> Viewer
    Admin --> UC12
    Admin --> UC13
    Admin --> UC14
    Admin --> UC15
    Admin --> UC16

    UC10 -.->|"embeddings & chat"| LLM
    UC16 -.->|"batch embeddings"| LLM
```

---

## Diagram 07: Core Domain Class Diagram

Models the primary JPA entities in `com.cinemora.*` along with their key attributes and associations.

```mermaid
classDiagram
    class User {
        +Long id
        +String email
        +String passwordHash
        +Role role
        +boolean enabled
    }
    class Profile {
        +Long id
        +String displayName
        +String avatarColor
        +MaturityLevel maturityLevel
        +String preferredLanguage
    }
    class Movie {
        +Long id
        +String title
        +String description
        +int releaseYear
        +int durationMinutes
        +BigDecimal rating
        +String contentRating
        +String director
        +String castMembers
        +String themes
        +String mood
        +boolean featured
        +boolean trending
        +int popularity
        +long viewCount
    }
    class Genre {
        +Long id
        +String name
        +String slug
    }
    class VideoAsset {
        +Long id
        +String assetType
        +String format
        +String url
        +String quality
        +int sortOrder
    }
    class Series {
        +Long id
        +String title
        +int startYear
        +Integer endYear
        +BigDecimal rating
        +String contentRating
    }
    class Season {
        +Long id
        +int seasonNumber
        +String title
    }
    class Episode {
        +Long id
        +int episodeNumber
        +String title
        +int durationMinutes
        +String videoUrl
    }
    class WatchlistItem {
        +Long id
        +Instant createdAt
    }
    class PlaybackProgress {
        +Long id
        +int positionSeconds
        +int durationSeconds
        +boolean completed
    }
    class Rating {
        +Long id
        +int score
    }
    class ChatSession {
        +Long id
        +String title
    }
    class ChatMessage {
        +Long id
        +String role
        +String content
        +String mode
        +String referencedMovieIds
    }
    class MovieEmbedding {
        +Long id
        +int chunkIndex
        +String content
        +byte[] embedding
        +int dimensions
        +String embeddingModel
        +String contentHash
    }

    User "1" -- "1" Profile : owns
    User "1" -- "*" WatchlistItem : saves
    User "1" -- "*" PlaybackProgress : tracks
    User "1" -- "*" Rating : submits
    User "1" -- "*" ChatSession : owns
    ChatSession "1" -- "*" ChatMessage : contains
    Movie "*" -- "*" Genre : categorizedBy
    Movie "1" -- "*" VideoAsset : hasRenditions
    Movie "1" -- "*" MovieEmbedding : indexedAs
    Movie "1" -- "*" WatchlistItem : savedIn
    Movie "1" -- "*" PlaybackProgress : resumedBy
    Movie "1" -- "*" Rating : ratedBy
    Series "*" -- "*" Genre : categorizedBy
    Series "1" -- "*" Season : has
    Season "1" -- "*" Episode : contains
```

---

## Diagram 08: Backend Service Layer & RAG Class Diagram

Highlights the core service interfaces, implementations, and collaborator methods.

```mermaid
classDiagram
    class AuthService {
        +register(RegisterRequest) AuthResponse
        +login(LoginRequest) AuthResponse
        +logout(String token) void
    }
    class JwtService {
        +generateToken(User) String
        +parseAndValidate(String) Claims
    }
    class MovieService {
        +search(MovieQuery) PageResponse
        +getDetail(Long id) MovieDetailDto
        +getSimilar(Long id) List~MovieSummaryDto~
    }
    class StreamingService {
        +authorizeMovieStream(Long movieId, UserPrincipal) PlaybackInfo
        +authorizeTrailerStream(Long movieId, UserPrincipal) PlaybackInfo
        +authorizeEpisodeStream(Long episodeId, UserPrincipal) PlaybackInfo
    }
    class StreamUrlPolicy {
        +validate(String url) void
        +isAllowedHost(String host) boolean
    }
    class ChatService {
        +chat(UserPrincipal, ChatRequest) ChatResponse
        +ground(String rawAnswer, List~RetrievedMovie~) GroundedResult
        +listSessions(Long userId) List~SessionDto~
    }
    class RetrievalService {
        +retrieve(String query, MaturityLevel) RetrievalResult
    }
    class QueryAnalyzer {
        +analyze(String query) QueryConstraints
    }
    class MovieIndexingService {
        +onMovieChanged(MovieChangedEvent) void
        +reindexAll() IndexStats
    }
    class EmbeddingService {
        <<interface>>
        +embed(String text) float[]
        +embedBatch(List~String~) List~float[]~
        +modelName() String
    }
    class VectorStore {
        <<interface>>
        +upsert(Long movieId, List~ChunkVector~) void
        +deleteByMovie(Long movieId) void
        +search(float[] queryVec, int topK) List~ScoredChunk~
    }
    class LlmService {
        <<interface>>
        +generate(String systemPrompt, List~Message~) String
        +isAvailable() boolean
    }

    AuthService --> JwtService
    StreamingService --> StreamUrlPolicy
    ChatService --> RetrievalService
    ChatService --> LlmService
    RetrievalService --> QueryAnalyzer
    RetrievalService --> EmbeddingService
    RetrievalService --> VectorStore
    MovieIndexingService --> EmbeddingService
    MovieIndexingService --> VectorStore
```

---

## Diagram 09: Entity-Relationship (ER) Database Schema Diagram

Represents all 18 tables defined in `backend/src/main/resources/db/migration/V1__schema.sql`.

```mermaid
erDiagram
    USERS ||--|| PROFILES : has
    USERS ||--o{ WATCHLIST_ITEMS : saves
    USERS ||--o{ PLAYBACK_PROGRESS : tracks
    USERS ||--o{ WATCH_HISTORY : logs
    USERS ||--o{ RATINGS : rates
    USERS ||--o{ CHAT_SESSIONS : owns
    CHAT_SESSIONS ||--o{ CHAT_MESSAGES : contains
    MOVIES ||--o{ MOVIE_GENRES : tagged
    GENRES ||--o{ MOVIE_GENRES : groups
    MOVIES ||--o{ VIDEO_ASSETS : has_renditions
    MOVIES ||--o{ MOVIE_EMBEDDINGS : has_vectors
    MOVIES ||--o{ WATCHLIST_ITEMS : bookmarked
    MOVIES ||--o{ PLAYBACK_PROGRESS : resumed
    MOVIES ||--o{ WATCH_HISTORY : viewed
    MOVIES ||--o{ RATINGS : scored
    SERIES ||--o{ SERIES_GENRES : tagged
    GENRES ||--o{ SERIES_GENRES : groups
    SERIES ||--o{ SEASONS : contains
    SEASONS ||--o{ EPISODES : contains
    REVOKED_TOKENS {
        varchar jti PK
        datetime expires_at
    }
```

---

## Diagram 10: Sequence Diagram — Authentication, JWT Validation & Logout Revocation

Traces user login, authenticated API access, and server-side token revocation upon logout.

```mermaid
sequenceDiagram
    actor User
    participant LoginPage as Angular LoginPage
    participant AuthCtrl as AuthController
    participant AuthSvc as AuthService
    participant DB as MySQL (users / revoked_tokens)
    participant JwtSvc as JwtService
    participant JwtFilter as JwtAuthenticationFilter

    User->>LoginPage: Enter email & password
    LoginPage->>AuthCtrl: POST /api/auth/login
    AuthCtrl->>AuthSvc: login(LoginRequest)
    AuthSvc->>DB: findByEmail(email)
    DB-->>AuthSvc: User (BCrypt hash, role, enabled)
    AuthSvc->>AuthSvc: passwordEncoder.matches()
    AuthSvc->>JwtSvc: generateToken(user) [jti, sub, role, exp]
    JwtSvc-->>AuthSvc: signed JWT
    AuthSvc-->>LoginPage: 200 OK { token, expiresAt, user }

    Note over LoginPage,JwtFilter: Subsequent Authenticated API Call
    LoginPage->>JwtFilter: GET /api/movies (Authorization: Bearer JWT)
    JwtFilter->>JwtSvc: parseAndValidate(token)
    JwtFilter->>DB: existsByJti(jti) in revoked_tokens
    DB-->>JwtFilter: false (active)
    JwtFilter->>DB: findById(userId) [fresh role & enabled check]
    DB-->>JwtFilter: UserPrincipal
    JwtFilter-->>LoginPage: 200 OK (Movies JSON)

    Note over User,DB: Logout Flow
    User->>LoginPage: Click Sign Out
    LoginPage->>AuthCtrl: POST /api/auth/logout
    AuthCtrl->>AuthSvc: logout(token)
    AuthSvc->>DB: INSERT INTO revoked_tokens (jti, expires_at)
    AuthSvc-->>LoginPage: 204 No Content
```

---

## Diagram 11: Sequence Diagram — Authorized HLS Streaming & Progress Resume

Illustrates how playback URLs remain hidden from catalogue responses and are securely authorized on demand.

```mermaid
sequenceDiagram
    actor Viewer
    participant Player as VideoPlayerComponent (hls.js)
    participant StreamCtrl as StreamingController
    participant StreamSvc as StreamingService
    participant Policy as StreamUrlPolicy
    participant DB as MySQL (movies / profiles / progress)
    participant CDN as Allow-Listed HLS/MP4 Host

    Viewer->>Player: Click Play on Movie #12
    Player->>StreamCtrl: GET /api/stream/movies/12 (Bearer JWT)
    StreamCtrl->>StreamSvc: authorizeMovieStream(12, principal)
    StreamSvc->>DB: Load Movie, VideoAssets, Profile, PlaybackProgress
    DB-->>StreamSvc: Movie (R), Profile (ADULT), Position (145s)
    StreamSvc->>StreamSvc: Verify Profile.maturityLevel allows Movie.contentRating
    StreamSvc->>Policy: validate(hlsUrl & fallbackMp4Urls)
    Policy-->>StreamSvc: Allowed (HTTPS + whitelisted host)
    StreamSvc-->>Player: 200 OK PlaybackInfo { sources[], resumeSeconds: 145 }

    Player->>CDN: Fetch HLS manifest (.m3u8) & segments
    CDN-->>Player: Adaptive video stream
    Player->>Player: Seek to 145s ("Resumed from 2:25")

    loop Every 15 seconds & on tab close
        Player->>DB: POST /api/history/progress { movieId: 12, position, duration }
        Note right of DB: Marks completed=true when position/duration >= 0.95
    end
```

---

## Diagram 12: Sequence Diagram — RAG AI Assistant Grounded Chat

Traces end-to-end semantic retrieval, constraint filtering, LLM generation, and anti-hallucination citation grounding.

```mermaid
sequenceDiagram
    actor Viewer
    participant UI as AssistantPage
    participant Ctrl as AiController
    participant ChatSvc as ChatService
    participant Analyzer as QueryAnalyzer
    participant RetSvc as RetrievalService
    participant EmbSvc as EmbeddingService
    participant VecStore as JpaVectorStore
    participant LLM as SpringAiLlmService (Gemini/OpenAI)
    participant DB as MySQL (chat_sessions / chat_messages)

    Viewer->>UI: "Action movie under 2 hours similar to John Wick"
    UI->>Ctrl: POST /api/ai/chat { message, sessionId }
    Ctrl->>ChatSvc: chat(principal, request)
    ChatSvc->>RetSvc: retrieve(query, profile.maturityLevel)
    RetSvc->>Analyzer: analyze(query)
    Analyzer-->>RetSvc: Constraints { maxDuration: 120, genre: Action, similarTo: "John Wick" }
    RetSvc->>EmbSvc: embed(query)
    EmbSvc-->>RetSvc: float[768] queryVector
    RetSvc->>VecStore: search(blendedVector, topK)
    VecStore-->>RetSvc: Ranked chunks (cosine similarity)
    RetSvc->>RetSvc: Apply hard filters + maturity + threshold + exclude "John Wick"
    RetSvc-->>ChatSvc: Top K grounded Movie candidates + Trace

    ChatSvc->>LLM: generate(systemPrompt + numbered context + history)
    LLM-->>ChatSvc: Raw text with [[movie:ID]] citations
    ChatSvc->>ChatSvc: ground() — keep only retrieved IDs, strip markers
    ChatSvc->>DB: Save USER & ASSISTANT ChatMessages
    ChatSvc-->>UI: 200 OK { reply, references[], mode: "LLM", trace }
```

---

## Diagram 13: Activity Diagram — Admin Movie Creation & Auto RAG Re-Indexing

Models the end-to-end workflow when an administrator uploads artwork and saves a new movie.

```mermaid
flowchart TD
    Start([Admin opens Movie Form]) --> Upload{Upload Poster / Backdrop?}
    Upload -->|Yes| Magic["UploadService: Inspect Magic Bytes\n(JPEG / PNG / WebP & <= 5 MB)"]
    Magic --> ValidImg{Valid Image?}
    ValidImg -->|No| ErrImg["Return 400 Bad Request"] --> Start
    ValidImg -->|Yes| SaveFile["Store under random UUID filename\nin UPLOADS_DIR"] --> SubmitForm
    Upload -->|No| SubmitForm["Submit MovieRequest JSON"]

    SubmitForm --> Validate["Bean Validation + StreamUrlPolicy check"]
    Validate --> ValidForm{Valid?}
    ValidForm -->|No| ErrForm["Return 400 with fieldErrors"] --> Start
    ValidForm -->|Yes| Persist["MovieAdminService: Save Movie & VideoAssets to MySQL"]

    Persist --> Event["Publish MovieChangedEvent"]
    Event --> BuildDoc["MovieDocumentBuilder: Assemble metadata, themes, mood, cast"]
    BuildDoc --> Hash["Compute SHA-256 content_hash"]
    Hash --> Changed{Hash changed?}
    Changed -->|No| Done([Return 201 Created to Admin])
    Changed -->|Yes| Chunk["TextChunker: Split into overlapping story & profile chunks"]
    Chunk --> Embed["EmbeddingService: Generate float32 vectors"]
    Embed --> Store["JpaVectorStore: Upsert into movie_embeddings + refresh in-memory index"]
    Store --> Done
```

---

## Diagram 14: State Machine Diagram — Video Playback & Progress Lifecycle

Represents the runtime states of `VideoPlayerComponent` and `PlaybackProgress` tracking.

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Authorizing : Click Play / Resume
    Authorizing --> Blocked : 401 / 403 Maturity or Policy Fail
    Blocked --> [*]
    Authorizing --> LoadingHLS : PlaybackInfo received (HLS primary)
    Authorizing --> LoadingMP4 : PlaybackInfo received (MP4 only)

    LoadingHLS --> Playing : Manifest & first segment ready
    LoadingHLS --> LoadingMP4 : Fatal HLS error (Auto-Failover)
    LoadingMP4 --> Playing : Metadata loaded

    Playing --> Buffering : Network stall
    Buffering --> Playing : Buffer refilled
    Playing --> Paused : User pause / Space / K
    Paused --> Playing : User resume
    Playing --> Playing : Periodic progress save (every 15s)

    Playing --> Completed : Progress >= 95%
    Completed --> [*] : Mark completed=true in DB

    Playing --> Stopped : Navigate away / Tab close
    Paused --> Stopped : Navigate away / Tab close
    Stopped --> [*] : Final progress flush
```

---

## Diagram 15: Deployment & Component Diagram (Docker Compose Topology)

Shows the physical container deployment, port mappings, persistent volumes, and external network boundaries.

```mermaid
flowchart TB
    subgraph ClientNode["<<device>> User Browser"]
        Browser["Angular 22 SPA + hls.js"]
    end

    subgraph DockerHost["<<executionEnvironment>> Docker Compose Host"]
        subgraph FeContainer["<<container>> cinemora-frontend (Nginx)"]
            NginxSrv["Nginx Server :80\n(Host Port :8088)\nStatic SPA + Proxy /api & /uploads"]
        end

        subgraph BeContainer["<<container>> cinemora-backend (Java 21 Non-Root)"]
            SpringBoot["Spring Boot 3.5 API :8080\n(Host Port :8090)\nSecurity · Domain · RAG Engine"]
        end

        subgraph DbContainer["<<container>> cinemora-mysql (MySQL 8)"]
            MySQL["MySQL 8 Engine :3306\n(Host Port :3307)\n18 Tables + Vector BLOBs"]
        end

        VolDB[("<<volume>> mysql_data")]
        VolUp[("<<volume>> uploads_data")]
    end

    subgraph CloudServices["<<cloud>> External Services"]
        Gemini["Google Gemini / OpenAI API\n(HTTPS /v1beta/openai)"]
        TMDB["TMDB Image CDN\n(Posters & Backdrops)"]
        MediaHosts["Allow-Listed Media Hosts\n(Mux, Shaka, Blender HLS/MP4)"]
    end

    Browser -->|"HTTP :8088"| NginxSrv
    NginxSrv -->|"HTTP :8080"| SpringBoot
    SpringBoot -->|"JDBC :3306"| MySQL
    MySQL --- VolDB
    SpringBoot --- VolUp
    SpringBoot -.->|"HTTPS"| Gemini
    Browser -.->|"HTTPS"| TMDB
    Browser -.->|"HTTPS"| MediaHosts
```
