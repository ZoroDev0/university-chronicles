import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AdminMovie,
  AdminUser,
  AiStatus,
  ChatMessage,
  ChatResponse,
  ChatSession,
  Dashboard,
  Genre,
  IndexReport,
  MaturityLevel,
  MovieRequest,
  Page,
  PlaybackInfo,
  Role,
  SeriesDetail,
  SeriesSummary,
  User,
  VideoAsset,
} from '../models';
import { toParams } from './movie.service';

@Injectable({ providedIn: 'root' })
export class SeriesService {
  private readonly http = inject(HttpClient);

  list(): Observable<SeriesSummary[]> {
    return this.http.get<SeriesSummary[]>('/api/series');
  }

  get(id: number): Observable<SeriesDetail> {
    return this.http.get<SeriesDetail>(`/api/series/${id}`);
  }
}

@Injectable({ providedIn: 'root' })
export class StreamingService {
  private readonly http = inject(HttpClient);

  movie(id: number): Observable<PlaybackInfo> {
    return this.http.get<PlaybackInfo>(`/api/stream/movies/${id}`);
  }

  trailer(id: number): Observable<PlaybackInfo> {
    return this.http.get<PlaybackInfo>(`/api/stream/movies/${id}/trailer`);
  }

  episode(id: number): Observable<PlaybackInfo> {
    return this.http.get<PlaybackInfo>(`/api/stream/episodes/${id}`);
  }
}

@Injectable({ providedIn: 'root' })
export class AiService {
  private readonly http = inject(HttpClient);

  status(): Observable<AiStatus> {
    return this.http.get<AiStatus>('/api/ai/status');
  }

  chat(message: string, sessionId?: number | null): Observable<ChatResponse> {
    return this.http.post<ChatResponse>('/api/ai/chat', { message, sessionId: sessionId ?? null });
  }

  sessions(): Observable<ChatSession[]> {
    return this.http.get<ChatSession[]>('/api/ai/sessions');
  }

  messages(sessionId: number): Observable<ChatMessage[]> {
    return this.http.get<ChatMessage[]>(`/api/ai/sessions/${sessionId}/messages`);
  }

  deleteSession(sessionId: number): Observable<void> {
    return this.http.delete<void>(`/api/ai/sessions/${sessionId}`);
  }
}

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly http = inject(HttpClient);

  update(body: { displayName: string; avatarColor: string; maturityLevel: MaturityLevel; preferredLanguage?: string | null }): Observable<User> {
    return this.http.put<User>('/api/profile', body);
  }
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);

  dashboard(): Observable<Dashboard> {
    return this.http.get<Dashboard>('/api/admin/dashboard');
  }

  movies(q = '', page = 0, size = 20): Observable<Page<AdminMovie>> {
    return this.http.get<Page<AdminMovie>>('/api/admin/movies', { params: toParams({ q, page, size }) });
  }

  movie(id: number): Observable<AdminMovie> {
    return this.http.get<AdminMovie>(`/api/admin/movies/${id}`);
  }

  createMovie(body: MovieRequest): Observable<AdminMovie> {
    return this.http.post<AdminMovie>('/api/admin/movies', body);
  }

  updateMovie(id: number, body: MovieRequest): Observable<AdminMovie> {
    return this.http.put<AdminMovie>(`/api/admin/movies/${id}`, body);
  }

  deleteMovie(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/movies/${id}`);
  }

  setFeatured(id: number, featured: boolean): Observable<AdminMovie> {
    return this.http.patch<AdminMovie>(`/api/admin/movies/${id}/featured`, { featured });
  }

  addAsset(movieId: number, body: Partial<VideoAsset>): Observable<VideoAsset> {
    return this.http.post<VideoAsset>(`/api/admin/movies/${movieId}/assets`, body);
  }

  removeAsset(movieId: number, assetId: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/movies/${movieId}/assets/${assetId}`);
  }

  genres(): Observable<Genre[]> {
    return this.http.get<Genre[]>('/api/admin/genres');
  }

  createGenre(name: string): Observable<Genre> {
    return this.http.post<Genre>('/api/admin/genres', { name });
  }

  updateGenre(id: number, name: string): Observable<Genre> {
    return this.http.put<Genre>(`/api/admin/genres/${id}`, { name });
  }

  deleteGenre(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/genres/${id}`);
  }

  upload(file: File): Observable<{ url: string; contentType: string; size: number }> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<{ url: string; contentType: string; size: number }>('/api/admin/uploads', form);
  }

  users(page = 0, size = 50): Observable<Page<AdminUser>> {
    return this.http.get<Page<AdminUser>>('/api/admin/users', { params: { page, size } });
  }

  changeRole(id: number, role: Role): Observable<AdminUser> {
    return this.http.patch<AdminUser>(`/api/admin/users/${id}/role`, { role });
  }

  reindex(): Observable<IndexReport> {
    return this.http.post<IndexReport>('/api/admin/ai/reindex', {}, { params: { force: true } });
  }
}
