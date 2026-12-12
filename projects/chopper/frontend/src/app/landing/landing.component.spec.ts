import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { LandingComponent } from './landing.component';

class IO {
  observe(): void {}
  disconnect(): void {}
}

describe('LandingComponent', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    (globalThis as unknown as { IntersectionObserver: unknown }).IntersectionObserver ??= IO;
    (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver ??= IO;
    await TestBed.configureTestingModule({
      imports: [LandingComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  function create() {
    const fixture = TestBed.createComponent(LandingComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('renders the hero, the disclaimer and credits every photographer', () => {
    const fixture = create();
    http.match(() => true).forEach((r) => r.flush({}));
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.headline')?.textContent).toContain('Prediction');
    expect(el.querySelector('[data-testid="disclaimer"]')?.textContent).toContain('educational and academic evaluation purposes');
    expect(el.querySelectorAll('.credits a').length).toBe(fixture.componentInstance.credits.length + 1);
  });

  it('builds model findings from real comparison results', async () => {
    const fixture = create();
    http.expectOne('/api/models/compare').flush({
      selection: { selected_display_name: 'Random Forest' },
      comparison: {
        test_table: [
          { model: 'Random Forest', TP: 47, FN: 7, 'ROC-AUC': 0.8081 },
          { model: 'XGBoost', TP: 46, FN: 8, 'ROC-AUC': 0.8163 },
        ],
        shap_importance_share: { XGBoost: { Glucose: 0.32, BMI: 0.22 } },
      },
    });
    http.expectOne('/api/dataset/summary').flush({ rows: 768 });
    await fixture.whenStable();
    const c = fixture.componentInstance;
    expect(c.records()).toBe(768);
    expect(c.findings()[0].quote).toContain('47 of 54');
    expect(c.findings()[0].who).toContain('selected');
    expect(c.findings()[1].quote).toContain('32%');
    expect(c.findings()[1].meta).toBe('ROC-AUC 0.816');
  });

  it('keeps non-numeric findings when the backend is unavailable', () => {
    const fixture = create();
    http.expectOne('/api/models/compare').flush({}, { status: 503, statusText: 'Unavailable' });
    // forkJoin cancels the dataset request once compare fails
    const quotes = fixture.componentInstance.findings().map((f) => f.quote).join(' ');
    expect(quotes).toContain('Glucose');
    expect(quotes).not.toMatch(/\d+ of \d+/);
  });

  it('arc carousel wraps around in both directions', () => {
    const c = create().componentInstance;
    http.match(() => true).forEach((r) => r.flush({}));
    const n = c.findings().length;
    c.prev();
    expect(c.active()).toBe(n - 1);
    c.next();
    expect(c.active()).toBe(0);
  });
});
