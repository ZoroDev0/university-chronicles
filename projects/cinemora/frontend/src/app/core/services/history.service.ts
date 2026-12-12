import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ContinueWatching, HistoryEntry, Page, ProgressResponse } from '../models';

@Injectable({ providedIn: 'root' })
export class HistoryService {
  private readonly http = inject(HttpClient);

  continueWatching(): Observable<ContinueWatching[]> {
    return this.http.get<ContinueWatching[]>('/api/history/continue-watching');
  }

  history(page = 0, size = 30): Observable<Page<HistoryEntry>> {
    return this.http.get<Page<HistoryEntry>>('/api/history', { params: { page, size } });
  }

  saveProgress(movieId: number, positionSeconds: number, durationSeconds: number, completed = false): Observable<ProgressResponse> {
    return this.http.post<ProgressResponse>('/api/history/progress', {
      movieId,
      positionSeconds: Math.max(0, Math.floor(positionSeconds)),
      durationSeconds: Math.max(0, Math.floor(durationSeconds)),
      completed,
    });
  }

  /**
   * Fire-and-forget save used while the page is unloading, when a normal XHR may be cancelled.
   * keepalive lets the browser finish the request after navigation.
   */
  saveProgressOnExit(token: string | null, movieId: number, positionSeconds: number, durationSeconds: number): void {
    if (!token) return;
    void fetch('/api/history/progress', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        movieId,
        positionSeconds: Math.floor(positionSeconds),
        durationSeconds: Math.floor(durationSeconds),
      }),
    }).catch(() => undefined);
  }

  removeFromContinueWatching(movieId: number): Observable<void> {
    return this.http.delete<void>(`/api/history/continue-watching/${movieId}`);
  }

  clear(): Observable<void> {
    return this.http.delete<void>('/api/history');
  }
}
