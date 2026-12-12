import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { WatchlistEntry } from '../models';

/** My List. Keeps a signal of saved movie ids so every card can show its saved state instantly. */
@Injectable({ providedIn: 'root' })
export class WatchlistService {
  private readonly http = inject(HttpClient);
  private readonly ids = signal<ReadonlySet<number>>(new Set());
  private loaded = false;

  readonly count = computed(() => this.ids().size);

  has(movieId: number): boolean {
    return this.ids().has(movieId);
  }

  /** Loads saved ids once per session (call again with force after login/logout). */
  load(force = false): void {
    if (this.loaded && !force) return;
    this.loaded = true;
    this.http.get<number[]>('/api/watchlist/ids').subscribe({
      next: (ids) => this.ids.set(new Set(ids)),
      error: () => (this.loaded = false),
    });
  }

  reset(): void {
    this.loaded = false;
    this.ids.set(new Set());
  }

  list(): Observable<WatchlistEntry[]> {
    return this.http.get<WatchlistEntry[]>('/api/watchlist').pipe(
      tap((entries) => this.ids.set(new Set(entries.map((e) => e.movie.id)))),
    );
  }

  add(movieId: number): Observable<unknown> {
    this.mutate(movieId, true);
    return this.http.post(`/api/watchlist/${movieId}`, {}).pipe(tap({ error: () => this.mutate(movieId, false) }));
  }

  remove(movieId: number): Observable<unknown> {
    this.mutate(movieId, false);
    return this.http.delete(`/api/watchlist/${movieId}`).pipe(tap({ error: () => this.mutate(movieId, true) }));
  }

  toggle(movieId: number): Observable<unknown> {
    return this.has(movieId) ? this.remove(movieId) : this.add(movieId);
  }

  private mutate(movieId: number, present: boolean): void {
    this.ids.update((current) => {
      const next = new Set(current);
      if (present) next.add(movieId);
      else next.delete(movieId);
      return next;
    });
  }
}
