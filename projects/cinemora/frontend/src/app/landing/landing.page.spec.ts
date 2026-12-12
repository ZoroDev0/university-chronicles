import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { movie } from '../../testing/fixtures';
import { LandingPage } from './landing.page';

describe('LandingPage', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [LandingPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  async function render() {
    const fixture = TestBed.createComponent(LandingPage);
    await fixture.whenStable();
    http.expectOne((r) => r.url === '/api/movies').flush({ content: [movie()], page: 0, size: 36, totalElements: 36, totalPages: 1, last: true });
    http.expectOne((r) => r.url === '/api/movies/trending').flush([
      movie({ id: 2, title: 'Dune' }),
      movie({ id: 3, title: 'John Wick' }),
    ]);
    http.expectOne('/api/genres').flush([{ id: 1, name: 'Action', slug: 'action' }]);
    http.expectOne('/api/series').flush([]);
    await fixture.whenStable();
    return fixture;
  }

  it('renders every section with live catalogue data', async () => {
    const fixture = await render();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.hero h1')?.textContent).toContain('Stories that');
    expect(el.querySelectorAll('.wall .row').length).toBe(3);
    expect(el.querySelectorAll('.top10 .slide:not(.end)').length).toBe(2);
    expect(el.querySelectorAll('.stack .card').length).toBe(4);
    expect(el.querySelectorAll('.faq li').length).toBe(5);
    expect(el.querySelector('.showreel video')?.getAttribute('src')).toContain('download.blender.org');
    expect(el.querySelector('.stats [data-count]')?.getAttribute('data-count')).toBe('36');
    expect(el.querySelectorAll('.ai .pick').length).toBe(1); // only titles that exist in the catalogue
  });

  it('falls back to a static page when animation is unsupported', async () => {
    const fixture = await render();
    await new Promise((r) => setTimeout(r));
    expect((fixture.nativeElement as HTMLElement).classList.contains('is-static')).toBe(true);
  });

  it('opens and closes FAQ answers', async () => {
    const fixture = await render();
    const first = fixture.nativeElement.querySelector('.faq li') as HTMLElement;
    (first.querySelector('button') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(first.classList.contains('open')).toBe(true);
    (first.querySelector('button') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(first.classList.contains('open')).toBe(false);
  });

  it('Get Started validates the email and goes to registration with it', async () => {
    const fixture = await render();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const form = fixture.nativeElement.querySelector('.hero form.email-form') as HTMLFormElement;
    const input = form.querySelector('input') as HTMLInputElement;

    form.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(navigate).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('.err')).not.toBeNull();

    input.value = 'new@viewer.dev';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    form.dispatchEvent(new Event('submit'));
    expect(navigate).toHaveBeenCalledWith(['/register'], { queryParams: { email: 'new@viewer.dev' } });
  });
});
