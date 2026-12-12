import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { movie } from '../../testing/fixtures';
import { MovieCardComponent } from './movie-card.component';
import { pageWindow } from './pagination.component';
import { ClockPipe, RuntimePipe } from './pipes';

describe('Shared UI', () => {
  describe('pipes', () => {
    it('formats runtimes and clocks', () => {
      expect(new RuntimePipe().transform(169)).toBe('2h 49m');
      expect(new RuntimePipe().transform(45)).toBe('45m');
      expect(new ClockPipe().transform(65)).toBe('1:05');
      expect(new ClockPipe().transform(3723)).toBe('1:02:03');
    });
  });

  describe('pageWindow', () => {
    it('shows every page for short ranges and ellipses for long ones', () => {
      expect(pageWindow(0, 3)).toEqual([0, 1, 2]);
      expect(pageWindow(5, 12)).toEqual([0, -1, 4, 5, 6, -1, 11]);
    });
  });

  describe('MovieCardComponent', () => {
    let http: HttpTestingController;

    beforeEach(() => {
      TestBed.configureTestingModule({
        imports: [MovieCardComponent],
        providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
      });
      http = TestBed.inject(HttpTestingController);
    });

    it('renders title, metadata and links to the details page', async () => {
      const fixture = TestBed.createComponent(MovieCardComponent);
      fixture.componentRef.setInput('movie', movie());
      await fixture.whenStable();
      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('strong')?.textContent).toContain('Interstellar');
      expect(el.textContent).toContain('2h 49m');
      expect(el.querySelector('a')?.getAttribute('href')).toBe('/movie/1');
    });

    it('shows a fallback when the poster fails to load', async () => {
      const fixture = TestBed.createComponent(MovieCardComponent);
      fixture.componentRef.setInput('movie', movie());
      await fixture.whenStable();
      fixture.nativeElement.querySelector('img').dispatchEvent(new Event('error'));
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('.fallback')?.textContent).toContain('Interstellar');
    });

    it('shows a progress bar for Continue Watching', async () => {
      const fixture = TestBed.createComponent(MovieCardComponent);
      fixture.componentRef.setInput('movie', movie());
      fixture.componentRef.setInput('progress', 40);
      await fixture.whenStable();
      expect((fixture.nativeElement.querySelector('.progress span') as HTMLElement).style.width).toBe('40%');
    });

    it('play navigates to the watch page and + adds to My List', async () => {
      const fixture = TestBed.createComponent(MovieCardComponent);
      fixture.componentRef.setInput('movie', movie({ id: 9 }));
      await fixture.whenStable();
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      const [play, add] = fixture.nativeElement.querySelectorAll('button.round') as NodeListOf<HTMLButtonElement>;

      play.click();
      expect(navigate).toHaveBeenCalledWith(['/watch', 9]);

      add.click();
      const req = http.expectOne('/api/watchlist/9');
      expect(req.request.method).toBe('POST');
      req.flush(null);
      await fixture.whenStable();
      expect(add.getAttribute('aria-label')).toBe('Remove from My List');
    });
  });
});
