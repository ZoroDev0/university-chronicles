import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, of, tap } from 'rxjs';
import { AuthResponse, User } from '../models';

const TOKEN_KEY = 'cinemora.token';
const USER_KEY = 'cinemora.user';
const EXPIRES_KEY = 'cinemora.expiresAt';

/** Holds the session (JWT + current user) as signals, persisted in localStorage. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly _token = signal<string | null>(null);
  private readonly _user = signal<User | null>(null);

  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => this._token() !== null && this._user() !== null);
  readonly isAdmin = computed(() => this._user()?.role === 'ADMIN');

  constructor() {
    this.restore();
  }

  token(): string | null {
    return this._token();
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/login', { email, password }).pipe(tap((r) => this.store(r)));
  }

  register(email: string, password: string, displayName: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>('/api/auth/register', { email, password, displayName })
      .pipe(tap((r) => this.store(r)));
  }

  /** Revokes the token server-side (best effort) and clears local state. */
  logout(redirect = true): void {
    if (this._token()) {
      this.http.post('/api/auth/logout', {}).pipe(catchError(() => of(null))).subscribe();
    }
    this.clear();
    if (redirect) {
      void this.router.navigate(['/']);
    }
  }

  /** Called when the server rejects the token (expired / revoked). */
  sessionExpired(): void {
    this.clear();
    void this.router.navigate(['/login'], { queryParams: { expired: 1 } });
  }

  refreshProfile(): Observable<User> {
    return this.http.get<User>('/api/auth/me').pipe(tap((u) => this.setUser(u)));
  }

  setUser(user: User): void {
    this._user.set(user);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  private store(r: AuthResponse): void {
    this._token.set(r.token);
    localStorage.setItem(TOKEN_KEY, r.token);
    localStorage.setItem(EXPIRES_KEY, r.expiresAt);
    this.setUser(r.user);
  }

  private restore(): void {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      const user = localStorage.getItem(USER_KEY);
      const expires = localStorage.getItem(EXPIRES_KEY);
      if (!token || !user || (expires && new Date(expires).getTime() <= Date.now())) {
        this.clear();
        return;
      }
      this._token.set(token);
      this._user.set(JSON.parse(user) as User);
    } catch {
      this.clear();
    }
  }

  private clear(): void {
    this._token.set(null);
    this._user.set(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(EXPIRES_KEY);
  }
}
