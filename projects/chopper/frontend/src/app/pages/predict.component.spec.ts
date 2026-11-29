import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { EXAMPLE, PredictComponent, buildPredictionForm } from './predict.component';

describe('Prediction form validation', () => {
  it('is invalid when empty and valid with the example input', () => {
    const form = buildPredictionForm();
    expect(form.valid).toBe(false);
    form.controls.features.setValue({ ...EXAMPLE });
    expect(form.valid).toBe(true);
  });

  it('enforces the configured ranges and integer fields', () => {
    const form = buildPredictionForm();
    form.controls.features.setValue({ ...EXAMPLE });
    const f = form.controls.features.controls;
    f.Glucose.setValue(301);
    expect(f.Glucose.hasError('max')).toBe(true);
    f.Glucose.setValue(0); // 0 is accepted and means "not measured"
    expect(f.Glucose.valid).toBe(true);
    f.Age.setValue(17);
    expect(f.Age.hasError('min')).toBe(true);
    f.Age.setValue(40.5);
    expect(f.Age.hasError('pattern')).toBe(true);
    f.BMI.setValue(null);
    expect(f.BMI.hasError('required')).toBe(true);
  });
});

describe('PredictComponent', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PredictComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  function setup() {
    const fixture = TestBed.createComponent(PredictComponent);
    fixture.detectChanges();
    http.expectOne('/api/models').flush([
      { name: 'random_forest', displayName: 'Random Forest', defaultModel: true },
      { name: 'knn', displayName: 'K-Nearest Neighbors', defaultModel: false },
    ]);
    return fixture;
  }

  it('shows the disclaimer and lists models', async () => {
    const fixture = setup();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="disclaimer"]')?.textContent).toContain('educational and academic evaluation purposes');
    expect(el.querySelectorAll('[data-testid="model-select"] option').length).toBe(3);
  });

  it('does not call the API for an invalid form and shows field errors', async () => {
    const fixture = setup();
    fixture.componentInstance.submit();
    await fixture.whenStable();
    http.expectNone('/api/predictions');
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="error"]')?.textContent).toContain('Invalid input');
    expect(el.querySelector('[data-testid="err-Glucose"]')).toBeTruthy();
  });

  it('submits valid input and renders the real response with SHAP explanation', async () => {
    const fixture = setup();
    const c = fixture.componentInstance;
    c.fillExample();
    c.form.controls.model.setValue('random_forest');
    c.submit();
    const req = http.expectOne('/api/predictions');
    expect(req.request.body).toEqual({ model: 'random_forest', features: EXAMPLE, topK: 8 });
    expect(c.loading()).toBe(true);
    req.flush({
      timestamp: '2026-11-27T10:00:00Z', modelName: 'random_forest', displayName: 'Random Forest', modelVersion: '1.0.0',
      predictedClass: 1, predictedLabel: 'Diabetic (class 1)', probability: 0.62, threshold: 0.24, calibrationMethod: 'raw',
      featuresTreatedAsMissing: ['Insulin'], disclaimer: 'Notice: This predictive engine is designed strictly for educational and academic evaluation purposes.',
      explanation: { method: 'SHAP', explainer: 'TreeExplainer', outputSpace: 'probability', baseValue: 0.31, explainedOutput: 0.62, text: 'Glucose pushed the output up.', note: 'n',
        contributions: [{ feature: 'Glucose', value: 138, shapValue: 0.2, direction: 'increases' }, { feature: 'BMI', value: 33.6, shapValue: 0.11, direction: 'increases' }] },
    });
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(c.loading()).toBe(false);
    expect(el.querySelector('[data-testid="predicted-label"]')?.textContent).toContain('Diabetic (class 1)');
    expect(el.querySelector('[data-testid="probability"]')?.textContent).toContain('62.0%');
    expect(el.querySelector('[data-testid="explanation-text"]')?.textContent).toContain('Glucose');
    expect(c.bars()?.length).toBe(2);
    expect(el.querySelectorAll('.drivers .chip').length).toBe(2);
  });

  it('loads the AI explanation when its tab is opened', async () => {
    const fixture = setup();
    const c = fixture.componentInstance;
    c.fillExample();
    c.submit();
    http.expectOne('/api/predictions').flush({
      timestamp: 't', modelName: 'random_forest', displayName: 'Random Forest', modelVersion: '1.0.0', predictedClass: 1,
      predictedLabel: 'Diabetic (class 1)', probability: 0.49, threshold: 0.24, calibrationMethod: 'raw', featuresTreatedAsMissing: ['Insulin'],
      explanation: { method: 'SHAP', explainer: 'TreeExplainer', outputSpace: 'probability', baseValue: 0.3, explainedOutput: 0.49, text: 't', note: 'n',
        contributions: [{ feature: 'Glucose', value: 138, shapValue: 0.09, direction: 'increases' }] },
    });
    c.openTab('ai');
    const req = http.expectOne('/api/insights/ai');
    expect(req.request.body).toEqual({ model: null, features: EXAMPLE });
    req.flush({ source: 'built-in', model: null, generatedAt: 'now', predictionModel: 'Random Forest', predictedClass: 1, probability: 0.49, threshold: 0.24,
      summary: 'The model output is above its screening threshold.', factors: [{ feature: 'Glucose', value: '138', direction: 'increases', explanation: 'Glucose raised it.' }],
      habits: [{ title: 'Balanced plate', detail: 'Vegetables first.' }], whenToSeeDoctor: 'Ask about an HbA1c test.', note: 'No AI key is configured yet', disclaimer: 'Notice' });
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="ai-summary"]')?.textContent).toContain('above its screening threshold');
    expect(el.querySelector('.ai-source')?.textContent).toContain('built-in');
    expect(el.querySelectorAll('.habit').length).toBe(1);
    c.openTab('ai'); // already loaded: no second request
    http.expectNone('/api/insights/ai');
  });

  it('marks optional lab values as not measured', () => {
    const fixture = setup();
    const c = fixture.componentInstance;
    c.toggleMissing('Insulin', true);
    expect(c.ctrl('Insulin').disabled).toBe(true);
    expect(c.form.getRawValue().features.Insulin).toBe(0);
    c.toggleMissing('Insulin', false);
    expect(c.ctrl('Insulin').value).toBeNull();
  });

  it('shows an error state when the ML service is unavailable', async () => {
    const fixture = setup();
    const c = fixture.componentInstance;
    c.fillExample();
    c.submit();
    http.expectOne('/api/predictions').flush(
      { title: 'ML service unavailable', detail: 'The machine-learning service is currently unreachable. Please retry later.' },
      { status: 503, statusText: 'Service Unavailable' },
    );
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="error"]')?.textContent).toContain('ML service unavailable');
    expect(el.querySelector('[data-testid="result"]')).toBeNull();
    expect(c.loading()).toBe(false);
  });
});
