import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Route, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { ADMIN, USER, authResponse } from '../../../testing/fixtures';
import { adminGuard, authGuard, guestGuard, guestMatch } from './auth.guards';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

describe('Authentication', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function signIn(user = USER): void {
    auth.login(user.email, 'pw').subscribe();
    http.expectOne('/api/auth/login').flush(authResponse(user));
  }

  const runGuard = (guard: typeof authGuard, url = '/my-list') =>
    TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
    );

  describe('AuthService', () => {
    it('stores the token and user after login and restores them from storage', () => {
      signIn();
      expect(auth.isAuthenticated()).toBe(true);
      expect(auth.token()).toBe('jwt-token');
      expect(localStorage.getItem('cinemora.token')).toBe('jwt-token');

      // A fresh service instance (e.g. page reload) restores the session.
      const restored = TestBed.runInInjectionContext(() => new AuthService());
      expect(restored.user()?.email).toBe(USER.email);
    });

    it('drops an expired stored session', () => {
      localStorage.setItem('cinemora.token', 'old');
      localStorage.setItem('cinemora.user', JSON.stringify(USER));
      localStorage.setItem('cinemora.expiresAt', new Date(Date.now() - 1000).toISOString());
      const restored = TestBed.runInInjectionContext(() => new AuthService());
      expect(restored.isAuthenticated()).toBe(false);
      expect(localStorage.getItem('cinemora.token')).toBeNull();
    });

    it('logout revokes server-side and clears local state', () => {
      signIn();
      auth.logout(false);
      http.expectOne('/api/auth/logout').flush(null);
      expect(auth.isAuthenticated()).toBe(false);
      expect(localStorage.getItem('cinemora.token')).toBeNull();
    });
  });

  describe('authInterceptor', () => {
    it('adds the bearer token to API calls only', () => {
      signIn();
      const client = TestBed.inject(HttpClient);
      client.get('/api/watchlist').subscribe();
      client.get('https://image.tmdb.org/x.jpg').subscribe();
      expect(http.expectOne('/api/watchlist').request.headers.get('Authorization')).toBe('Bearer jwt-token');
      expect(http.expectOne('https://image.tmdb.org/x.jpg').request.headers.has('Authorization')).toBe(false);
    });

    it('ends the session when the API answers 401', () => {
      signIn();
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      TestBed.inject(HttpClient).get('/api/watchlist').subscribe({ error: () => undefined });
      http.expectOne('/api/watchlist').flush({}, { status: 401, statusText: 'Unauthorized' });
      expect(auth.isAuthenticated()).toBe(false);
      expect(navigate).toHaveBeenCalledWith(['/login'], { queryParams: { expired: 1 } });
    });
  });

  describe('guards', () => {
    it('authGuard redirects anonymous users to login with a return URL', () => {
      const result = runGuard(authGuard) as UrlTree;
      expect(result.toString()).toBe('/login?returnUrl=%2Fmy-list');
    });

    it('guestMatch serves the landing page at "/" only to signed-out visitors', () => {
      const match = () => TestBed.runInInjectionContext(() => guestMatch({} as Route, [], {} as Parameters<typeof guestMatch>[2]));
      expect(match()).toBe(true);
      signIn();
      expect(match()).toBe(false);
    });

    it('authGuard allows signed-in users', () => {
      signIn();
      expect(runGuard(authGuard)).toBe(true);
    });

    it('adminGuard blocks regular users and allows admins', () => {
      signIn(USER);
      expect((runGuard(adminGuard, '/admin') as UrlTree).toString()).toBe('/');
      auth.logout(false);
      http.expectOne('/api/auth/logout').flush(null);
      signIn(ADMIN);
      expect(runGuard(adminGuard, '/admin')).toBe(true);
    });

    it('guestGuard sends signed-in users home', () => {
      expect(runGuard(guestGuard, '/login')).toBe(true);
      signIn();
      expect((runGuard(guestGuard, '/login') as UrlTree).toString()).toBe('/');
    });
  });
});
