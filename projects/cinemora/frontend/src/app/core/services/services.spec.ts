import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { movie } from '../../../testing/fixtures';
import { MovieService } from './movie.service';
import { errorMessage } from './ui.services';
import { WatchlistService } from './watchlist.service';
import { HttpErrorResponse } from '@angular/common/http';

describe('API services', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  describe('MovieService', () => {
    it('sends only the filters that are set', () => {
      TestBed.inject(MovieService).list({ genre: 'action', page: 2, size: 24, q: '', sort: undefined }).subscribe();
      const req = http.expectOne((r) => r.url === '/api/movies');
      expect(req.request.params.get('genre')).toBe('action');
      expect(req.request.params.get('page')).toBe('2');
      expect(req.request.params.has('q')).toBe(false);
      expect(req.request.params.has('sort')).toBe(false);
      req.flush({ content: [], page: 2, size: 24, totalElements: 0, totalPages: 0, last: true });
    });

    it('calls the search, detail and similar endpoints', () => {
      const svc = TestBed.inject(MovieService);
      let title = '';
      svc.search('nolan').subscribe();
      svc.get(5).subscribe((m) => (title = m.title));
      svc.similar(5, 6).subscribe();
      expect(http.expectOne((r) => r.url === '/api/movies/search').request.params.get('q')).toBe('nolan');
      http.expectOne('/api/movies/5').flush({ ...movie({ id: 5, title: 'Inception' }), cast: [], themes: [], mood: [] });
      expect(http.expectOne((r) => r.url === '/api/movies/5/similar').request.params.get('limit')).toBe('6');
      expect(title).toBe('Inception');
    });

    it('caches the genre list', () => {
      const svc = TestBed.inject(MovieService);
      svc.genres().subscribe();
      svc.genres().subscribe();
      http.expectOne('/api/genres').flush([{ id: 1, name: 'Action', slug: 'action' }]);
    });
  });

  describe('WatchlistService', () => {
    it('updates saved state optimistically and rolls back on failure', () => {
      const svc = TestBed.inject(WatchlistService);
      svc.add(3).subscribe({ error: () => undefined });
      expect(svc.has(3)).toBe(true);
      http.expectOne('/api/watchlist/3').flush({}, { status: 500, statusText: 'Server Error' });
      expect(svc.has(3)).toBe(false);
    });

    it('toggle removes a saved movie', () => {
      const svc = TestBed.inject(WatchlistService);
      svc.load();
      http.expectOne('/api/watchlist/ids').flush([3, 4]);
      expect(svc.count()).toBe(2);
      svc.toggle(3).subscribe();
      const req = http.expectOne('/api/watchlist/3');
      expect(req.request.method).toBe('DELETE');
      req.flush(null);
      expect(svc.has(3)).toBe(false);
    });
  });

  describe('errorMessage', () => {
    it('prefers field errors, then the API message, then a friendly fallback', () => {
      const field = new HttpErrorResponse({ status: 400, error: { message: 'Validation failed', fieldErrors: { title: 'must not be blank' } } });
      expect(errorMessage(field)).toBe('title: must not be blank');
      expect(errorMessage(new HttpErrorResponse({ status: 409, error: { message: 'Exists' } }))).toBe('Exists');
      expect(errorMessage(new HttpErrorResponse({ status: 0 }))).toContain('Cannot reach');
    });
  });
});
