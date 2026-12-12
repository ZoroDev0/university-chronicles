import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { Genre, MovieDetail, MovieQuery, MovieSummary, Page, PersonalPicks, RatingSummary } from '../models';

@Injectable({ providedIn: 'root' })
export class MovieService {
  private readonly http = inject(HttpClient);
  private genres$?: Observable<Genre[]>;

  list(query: MovieQuery = {}): Observable<Page<MovieSummary>> {
    return this.http.get<Page<MovieSummary>>('/api/movies', { params: toParams(query) });
  }

  search(q: string, page = 0, size = 24): Observable<Page<MovieSummary>> {
    return this.http.get<Page<MovieSummary>>('/api/movies/search', { params: toParams({ q, page, size }) });
  }

  byGenre(genreId: number, page = 0, size = 20, sort?: string): Observable<Page<MovieSummary>> {
    return this.http.get<Page<MovieSummary>>(`/api/movies/genre/${genreId}`, {
      params: toParams({ page, size, sort }),
    });
  }

  get(id: number): Observable<MovieDetail> {
    return this.http.get<MovieDetail>(`/api/movies/${id}`);
  }

  featured(): Observable<MovieSummary[]> {
    return this.http.get<MovieSummary[]>('/api/movies/featured');
  }

  trending(limit = 20): Observable<MovieSummary[]> {
    return this.http.get<MovieSummary[]>('/api/movies/trending', { params: { limit } });
  }

  popular(limit = 20): Observable<MovieSummary[]> {
    return this.http.get<MovieSummary[]>('/api/movies/popular', { params: { limit } });
  }

  recent(limit = 20): Observable<MovieSummary[]> {
    return this.http.get<MovieSummary[]>('/api/movies/recent', { params: { limit } });
  }

  similar(id: number, limit = 12): Observable<MovieSummary[]> {
    return this.http.get<MovieSummary[]>(`/api/movies/${id}/similar`, { params: { limit } });
  }

  recommendations(limit = 20): Observable<PersonalPicks> {
    return this.http.get<PersonalPicks>('/api/recommendations', { params: { limit } });
  }

  /** Genres rarely change, so the list is cached for the session. */
  genres(): Observable<Genre[]> {
    this.genres$ ??= this.http.get<Genre[]>('/api/genres').pipe(shareReplay(1));
    return this.genres$;
  }

  invalidateGenres(): void {
    this.genres$ = undefined;
  }

  rating(movieId: number): Observable<RatingSummary> {
    return this.http.get<RatingSummary>(`/api/ratings/${movieId}`);
  }

  rate(movieId: number, score: number): Observable<RatingSummary> {
    return this.http.put<RatingSummary>(`/api/ratings/${movieId}`, { score });
  }
}

export function toParams(obj: object): HttpParams {
  let params = new HttpParams();
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined && v !== null && v !== '') {
      params = params.set(k, String(v));
    }
  }
  return params;
}
