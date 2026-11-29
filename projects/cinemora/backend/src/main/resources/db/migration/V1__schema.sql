-- CINEMORA core schema (MySQL 8). Kept portable enough to also run on H2 (MySQL mode) for tests.

CREATE TABLE users (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    email         VARCHAR(190) NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    role          VARCHAR(20)  NOT NULL,
    enabled       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_users PRIMARY KEY (id),
    CONSTRAINT uk_users_email UNIQUE (email),
    CONSTRAINT ck_users_role CHECK (role IN ('USER', 'ADMIN'))
);

CREATE TABLE profiles (
    id                 BIGINT       NOT NULL AUTO_INCREMENT,
    user_id            BIGINT       NOT NULL,
    display_name       VARCHAR(60)  NOT NULL,
    avatar_color       VARCHAR(16)  NOT NULL DEFAULT '#E50914',
    maturity_level     VARCHAR(10)  NOT NULL DEFAULT 'ADULT',
    preferred_language VARCHAR(40)  NULL,
    created_at         DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at         DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_profiles PRIMARY KEY (id),
    CONSTRAINT uk_profiles_user UNIQUE (user_id),
    CONSTRAINT fk_profiles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT ck_profiles_maturity CHECK (maturity_level IN ('KIDS', 'TEEN', 'ADULT'))
);

CREATE TABLE revoked_tokens (
    jti        VARCHAR(64) NOT NULL,
    expires_at DATETIME(6) NOT NULL,
    CONSTRAINT pk_revoked_tokens PRIMARY KEY (jti)
);
CREATE INDEX idx_revoked_tokens_expires ON revoked_tokens (expires_at);

CREATE TABLE genres (
    id         BIGINT      NOT NULL AUTO_INCREMENT,
    name       VARCHAR(60) NOT NULL,
    slug       VARCHAR(60) NOT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_genres PRIMARY KEY (id),
    CONSTRAINT uk_genres_name UNIQUE (name),
    CONSTRAINT uk_genres_slug UNIQUE (slug)
);

CREATE TABLE movies (
    id               BIGINT        NOT NULL AUTO_INCREMENT,
    title            VARCHAR(200)  NOT NULL,
    description      TEXT          NOT NULL,
    release_year     INT           NOT NULL,
    duration_minutes INT           NOT NULL,
    rating           DECIMAL(3, 1) NOT NULL DEFAULT 0.0,
    poster_url       VARCHAR(500)  NULL,
    backdrop_url     VARCHAR(500)  NULL,
    trailer_url      VARCHAR(500)  NULL,
    video_url        VARCHAR(500)  NULL,
    language         VARCHAR(40)   NOT NULL DEFAULT 'English',
    content_rating   VARCHAR(10)   NOT NULL DEFAULT 'PG-13',
    director         VARCHAR(200)  NULL,
    cast_members     VARCHAR(500)  NULL,
    themes           VARCHAR(500)  NULL,
    mood             VARCHAR(300)  NULL,
    featured         BOOLEAN       NOT NULL DEFAULT FALSE,
    trending         BOOLEAN       NOT NULL DEFAULT FALSE,
    popularity       INT           NOT NULL DEFAULT 0,
    view_count       BIGINT        NOT NULL DEFAULT 0,
    created_at       DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at       DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_movies PRIMARY KEY (id),
    CONSTRAINT ck_movies_year CHECK (release_year BETWEEN 1888 AND 2100),
    CONSTRAINT ck_movies_duration CHECK (duration_minutes > 0),
    CONSTRAINT ck_movies_rating CHECK (rating BETWEEN 0 AND 10)
);
CREATE INDEX idx_movies_title ON movies (title);
CREATE INDEX idx_movies_featured ON movies (featured);
CREATE INDEX idx_movies_trending ON movies (trending, popularity);
CREATE INDEX idx_movies_created ON movies (created_at);
CREATE INDEX idx_movies_year ON movies (release_year);

CREATE TABLE movie_genres (
    movie_id BIGINT NOT NULL,
    genre_id BIGINT NOT NULL,
    CONSTRAINT pk_movie_genres PRIMARY KEY (movie_id, genre_id),
    CONSTRAINT fk_movie_genres_movie FOREIGN KEY (movie_id) REFERENCES movies (id) ON DELETE CASCADE,
    CONSTRAINT fk_movie_genres_genre FOREIGN KEY (genre_id) REFERENCES genres (id) ON DELETE CASCADE
);
CREATE INDEX idx_movie_genres_genre ON movie_genres (genre_id);

CREATE TABLE video_assets (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    movie_id    BIGINT       NOT NULL,
    asset_type  VARCHAR(20)  NOT NULL,
    format      VARCHAR(10)  NOT NULL,
    url         VARCHAR(500) NOT NULL,
    quality     VARCHAR(20)  NULL,
    label       VARCHAR(120) NULL,
    sort_order  INT          NOT NULL DEFAULT 0,
    created_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_video_assets PRIMARY KEY (id),
    CONSTRAINT fk_video_assets_movie FOREIGN KEY (movie_id) REFERENCES movies (id) ON DELETE CASCADE,
    CONSTRAINT ck_video_assets_type CHECK (asset_type IN ('FEATURE', 'TRAILER')),
    CONSTRAINT ck_video_assets_format CHECK (format IN ('HLS', 'MP4'))
);
CREATE INDEX idx_video_assets_movie ON video_assets (movie_id, asset_type, sort_order);

CREATE TABLE series (
    id             BIGINT        NOT NULL AUTO_INCREMENT,
    title          VARCHAR(200)  NOT NULL,
    description    TEXT          NOT NULL,
    start_year     INT           NOT NULL,
    end_year       INT           NULL,
    rating         DECIMAL(3, 1) NOT NULL DEFAULT 0.0,
    poster_url     VARCHAR(500)  NULL,
    backdrop_url   VARCHAR(500)  NULL,
    trailer_url    VARCHAR(500)  NULL,
    language       VARCHAR(40)   NOT NULL DEFAULT 'English',
    content_rating VARCHAR(10)   NOT NULL DEFAULT 'TV-14',
    featured       BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at     DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at     DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_series PRIMARY KEY (id)
);
CREATE INDEX idx_series_title ON series (title);

CREATE TABLE series_genres (
    series_id BIGINT NOT NULL,
    genre_id  BIGINT NOT NULL,
    CONSTRAINT pk_series_genres PRIMARY KEY (series_id, genre_id),
    CONSTRAINT fk_series_genres_series FOREIGN KEY (series_id) REFERENCES series (id) ON DELETE CASCADE,
    CONSTRAINT fk_series_genres_genre FOREIGN KEY (genre_id) REFERENCES genres (id) ON DELETE CASCADE
);

CREATE TABLE seasons (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    series_id     BIGINT       NOT NULL,
    season_number INT          NOT NULL,
    title         VARCHAR(200) NULL,
    release_year  INT          NULL,
    created_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_seasons PRIMARY KEY (id),
    CONSTRAINT uk_seasons_series_number UNIQUE (series_id, season_number),
    CONSTRAINT fk_seasons_series FOREIGN KEY (series_id) REFERENCES series (id) ON DELETE CASCADE
);

CREATE TABLE episodes (
    id               BIGINT       NOT NULL AUTO_INCREMENT,
    season_id        BIGINT       NOT NULL,
    episode_number   INT          NOT NULL,
    title            VARCHAR(200) NOT NULL,
    description      TEXT         NULL,
    duration_minutes INT          NOT NULL,
    video_url        VARCHAR(500) NULL,
    created_at       DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at       DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_episodes PRIMARY KEY (id),
    CONSTRAINT uk_episodes_season_number UNIQUE (season_id, episode_number),
    CONSTRAINT fk_episodes_season FOREIGN KEY (season_id) REFERENCES seasons (id) ON DELETE CASCADE
);

CREATE TABLE watchlist_items (
    id         BIGINT      NOT NULL AUTO_INCREMENT,
    user_id    BIGINT      NOT NULL,
    movie_id   BIGINT      NOT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_watchlist_items PRIMARY KEY (id),
    CONSTRAINT uk_watchlist_user_movie UNIQUE (user_id, movie_id),
    CONSTRAINT fk_watchlist_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_watchlist_movie FOREIGN KEY (movie_id) REFERENCES movies (id) ON DELETE CASCADE
);
CREATE INDEX idx_watchlist_user_created ON watchlist_items (user_id, created_at);

-- Current resume state: exactly one row per (user, movie).
CREATE TABLE playback_progress (
    id               BIGINT      NOT NULL AUTO_INCREMENT,
    user_id          BIGINT      NOT NULL,
    movie_id         BIGINT      NOT NULL,
    position_seconds INT         NOT NULL DEFAULT 0,
    duration_seconds INT         NOT NULL DEFAULT 0,
    completed        BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at       DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at       DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_playback_progress PRIMARY KEY (id),
    CONSTRAINT uk_progress_user_movie UNIQUE (user_id, movie_id),
    CONSTRAINT fk_progress_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_progress_movie FOREIGN KEY (movie_id) REFERENCES movies (id) ON DELETE CASCADE
);
CREATE INDEX idx_progress_user_updated ON playback_progress (user_id, updated_at);

-- Append-only log of viewing sessions (audit trail + analytics).
CREATE TABLE watch_history (
    id               BIGINT      NOT NULL AUTO_INCREMENT,
    user_id          BIGINT      NOT NULL,
    movie_id         BIGINT      NOT NULL,
    started_at       DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    last_position    INT         NOT NULL DEFAULT 0,
    completed        BOOLEAN     NOT NULL DEFAULT FALSE,
    updated_at       DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_watch_history PRIMARY KEY (id),
    CONSTRAINT fk_history_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_history_movie FOREIGN KEY (movie_id) REFERENCES movies (id) ON DELETE CASCADE
);
CREATE INDEX idx_history_user_started ON watch_history (user_id, started_at);
CREATE INDEX idx_history_movie ON watch_history (movie_id);

CREATE TABLE ratings (
    id         BIGINT      NOT NULL AUTO_INCREMENT,
    user_id    BIGINT      NOT NULL,
    movie_id   BIGINT      NOT NULL,
    score      INT         NOT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_ratings PRIMARY KEY (id),
    CONSTRAINT uk_ratings_user_movie UNIQUE (user_id, movie_id),
    CONSTRAINT fk_ratings_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_ratings_movie FOREIGN KEY (movie_id) REFERENCES movies (id) ON DELETE CASCADE,
    CONSTRAINT ck_ratings_score CHECK (score BETWEEN 1 AND 5)
);

CREATE TABLE chat_sessions (
    id         BIGINT       NOT NULL AUTO_INCREMENT,
    user_id    BIGINT       NOT NULL,
    title      VARCHAR(200) NOT NULL,
    created_at DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_chat_sessions PRIMARY KEY (id),
    CONSTRAINT fk_chat_sessions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX idx_chat_sessions_user ON chat_sessions (user_id, updated_at);

CREATE TABLE chat_messages (
    id                   BIGINT       NOT NULL AUTO_INCREMENT,
    session_id           BIGINT       NOT NULL,
    role                 VARCHAR(20)  NOT NULL,
    content              TEXT         NOT NULL,
    mode                 VARCHAR(30)  NULL,
    referenced_movie_ids VARCHAR(500) NULL,
    created_at           DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_chat_messages PRIMARY KEY (id),
    CONSTRAINT fk_chat_messages_session FOREIGN KEY (session_id) REFERENCES chat_sessions (id) ON DELETE CASCADE,
    CONSTRAINT ck_chat_messages_role CHECK (role IN ('USER', 'ASSISTANT'))
);
CREATE INDEX idx_chat_messages_session ON chat_messages (session_id, created_at);

-- RAG vector storage: one row per chunk of a movie's semantic document.
CREATE TABLE movie_embeddings (
    id              BIGINT       NOT NULL AUTO_INCREMENT,
    movie_id        BIGINT       NOT NULL,
    chunk_index     INT          NOT NULL,
    content         TEXT         NOT NULL,
    embedding       LONGBLOB     NOT NULL,
    dimensions      INT          NOT NULL,
    embedding_model VARCHAR(100) NOT NULL,
    content_hash    VARCHAR(64)  NOT NULL,
    created_at      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_movie_embeddings PRIMARY KEY (id),
    CONSTRAINT uk_movie_embeddings_chunk UNIQUE (movie_id, chunk_index, embedding_model),
    CONSTRAINT fk_movie_embeddings_movie FOREIGN KEY (movie_id) REFERENCES movies (id) ON DELETE CASCADE
);
CREATE INDEX idx_movie_embeddings_model ON movie_embeddings (embedding_model);
