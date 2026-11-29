// API contracts mirrored from the Spring Boot DTOs.

export type Role = 'USER' | 'ADMIN';
export type MaturityLevel = 'KIDS' | 'TEEN' | 'ADULT';

export interface User {
  id: number;
  email: string;
  role: Role;
  displayName: string;
  avatarColor: string;
  maturityLevel: MaturityLevel;
  createdAt?: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  expiresAt: string;
  user: User;
}

export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface Genre {
  id: number;
  name: string;
  slug: string;
}

export interface MovieSummary {
  id: number;
  title: string;
  description: string;
  releaseYear: number;
  durationMinutes: number;
  rating: number;
  posterUrl?: string;
  backdropUrl?: string;
  contentRating: string;
  language: string;
  featured: boolean;
  trending: boolean;
  genres: string[];
}

export interface MovieDetail {
  id: number;
  title: string;
  description: string;
  releaseYear: number;
  durationMinutes: number;
  rating: number;
  posterUrl?: string;
  backdropUrl?: string;
  trailerUrl?: string;
  language: string;
  contentRating: string;
  director?: string;
  cast: string[];
  themes: string[];
  mood: string[];
  featured: boolean;
  trending: boolean;
  playable: boolean;
  genres: Genre[];
  createdAt: string;
}

export interface MovieQuery {
  q?: string;
  genreId?: number;
  genre?: string;
  year?: number;
  maxDuration?: number;
  page?: number;
  size?: number;
  sort?: string;
}

export interface PlaybackSource {
  url: string;
  format: 'HLS' | 'MP4';
  label?: string;
}

export interface PlaybackInfo {
  sessionId: string;
  kind: 'MOVIE' | 'TRAILER' | 'EPISODE';
  contentId: number;
  movieId?: number;
  title: string;
  subtitle?: string;
  posterUrl?: string;
  backdropUrl?: string;
  sources: PlaybackSource[];
  resumePositionSeconds: number;
  durationSeconds: number;
  trackProgress: boolean;
  demoMedia: boolean;
  notice?: string;
  expiresAt: string;
}

export interface WatchlistEntry {
  movie: MovieSummary;
  addedAt: string;
}

export interface ContinueWatching {
  movie: MovieSummary;
  positionSeconds: number;
  durationSeconds: number;
  percent: number;
  updatedAt: string;
}

export interface HistoryEntry {
  id: number;
  movie: MovieSummary;
  watchedAt: string;
  lastPositionSeconds: number;
  completed: boolean;
}

export interface ProgressResponse {
  movieId: number;
  positionSeconds: number;
  durationSeconds: number;
  completed: boolean;
  percent: number;
  updatedAt: string;
}

export interface RatingSummary {
  movieId: number;
  myScore?: number;
  averageScore: number;
  ratingCount: number;
}

export interface PersonalPicks {
  basedOn: string[];
  movies: MovieSummary[];
}

export interface SeriesSummary {
  id: number;
  title: string;
  description: string;
  startYear: number;
  endYear?: number;
  rating: number;
  posterUrl?: string;
  backdropUrl?: string;
  contentRating: string;
  language: string;
  featured: boolean;
  seasonCount: number;
  genres: string[];
}

export interface Episode {
  id: number;
  episodeNumber: number;
  title: string;
  description?: string;
  durationMinutes: number;
  playable: boolean;
}

export interface Season {
  id: number;
  seasonNumber: number;
  title?: string;
  releaseYear?: number;
  episodes: Episode[];
}

export interface SeriesDetail {
  series: SeriesSummary;
  trailerUrl?: string;
  seasons: Season[];
}

// AI ------------------------------------------------------------------------------------------------------

export type ChatMode = 'LLM' | 'DEMO_FALLBACK' | 'LLM_ERROR_FALLBACK';

export interface ChatMessage {
  id: number;
  role: 'USER' | 'ASSISTANT';
  content: string;
  mode?: ChatMode;
  references: MovieSummary[];
  createdAt: string;
}

export interface RetrievalTrace {
  embeddingModel: string;
  semanticEmbedding: boolean;
  llmModel: string;
  constraints: string[];
  candidates: { movieId: number; title: string; score: number }[];
}

export interface ChatResponse {
  sessionId: number;
  sessionTitle: string;
  userMessage: ChatMessage;
  reply: ChatMessage;
  mode: ChatMode;
  retrieval: RetrievalTrace;
}

export interface ChatSession {
  id: number;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface AiStatus {
  llmEnabled: boolean;
  llmModel: string;
  embeddingModel: string;
  semanticEmbedding: boolean;
  indexedChunks: number;
  indexReady: boolean;
  mode: ChatMode;
}

// Admin ---------------------------------------------------------------------------------------------------

export interface VideoAsset {
  id: number;
  assetType: 'FEATURE' | 'TRAILER';
  format: 'HLS' | 'MP4';
  url: string;
  quality?: string;
  label?: string;
  sortOrder: number;
}

export interface AdminMovie {
  id: number;
  title: string;
  description: string;
  releaseYear: number;
  durationMinutes: number;
  rating: number;
  posterUrl?: string;
  backdropUrl?: string;
  trailerUrl?: string;
  videoUrl?: string;
  language: string;
  contentRating: string;
  director?: string;
  castMembers?: string;
  themes?: string;
  mood?: string;
  featured: boolean;
  trending: boolean;
  popularity: number;
  viewCount: number;
  genres: Genre[];
  videoAssets: VideoAsset[];
  createdAt: string;
  updatedAt: string;
}

export interface MovieRequest {
  title: string;
  description: string;
  releaseYear: number;
  durationMinutes: number;
  rating: number;
  posterUrl?: string | null;
  backdropUrl?: string | null;
  trailerUrl?: string | null;
  videoUrl?: string | null;
  language: string;
  contentRating: string;
  director?: string | null;
  castMembers?: string | null;
  themes?: string | null;
  mood?: string | null;
  featured: boolean;
  trending: boolean;
  popularity: number;
  genreIds: number[];
}

export interface AdminUser {
  id: number;
  email: string;
  role: Role;
  enabled: boolean;
  displayName: string;
  createdAt: string;
}

export interface Dashboard {
  totalUsers: number;
  totalAdmins: number;
  totalMovies: number;
  totalSeries: number;
  totalGenres: number;
  totalWatchlistEntries: number;
  totalPlaybackSessions: number;
  featuredMovies: number;
  popularMovies: { movie: MovieSummary; views: number; watchlistCount: number }[];
  recentUsers: AdminUser[];
  genreDistribution: { name: string; movieCount: number }[];
  aiMode: ChatMode;
  indexedChunks: number;
}

export interface IndexReport {
  model: string;
  indexed: number;
  skipped: number;
  chunks: number;
  millis: number;
}

export interface ApiError {
  status: number;
  error: string;
  message: string;
  fieldErrors?: Record<string, string>;
}
