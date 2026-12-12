import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApiError, ApiService } from './api.service';
import { PatientFeatures } from './models';

const PATIENT: PatientFeatures = { Pregnancies: 2, Glucose: 138, BloodPressure: 62, SkinThickness: 35, Insulin: 0, BMI: 33.6, DiabetesPedigreeFunction: 0.127, Age: 47 };

describe('ApiService', () => {
  let api: ApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(ApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('posts predictions to the backend with Pima feature names', () => {
    let label = '';
    api.predict({ model: 'random_forest', features: PATIENT, topK: 8 }).subscribe((r) => (label = r.predictedLabel));
    const req = http.expectOne('/api/predictions');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.features.Glucose).toBe(138);
    expect(req.request.body.model).toBe('random_forest');
    req.flush({ predictedLabel: 'Diabetic (class 1)', predictedClass: 1, probability: 0.6, threshold: 0.24 });
    expect(label).toBe('Diabetic (class 1)');
  });

  it('maps backend problem details to ApiError including field errors', () => {
    let err: ApiError | undefined;
    api.predict({ model: null, features: PATIENT }).subscribe({ error: (e) => (err = e) });
    http.expectOne('/api/predictions').flush(
      { title: 'Validation failed', detail: 'One or more fields are invalid.', errors: { 'features.glucose': 'must be <= 300' } },
      { status: 400, statusText: 'Bad Request' },
    );
    expect(err?.status).toBe(400);
    expect(err?.title).toBe('Validation failed');
    expect(err?.fieldErrors?.['features.glucose']).toContain('300');
  });

  it('maps a network failure to "Backend unreachable"', () => {
    let err: ApiError | undefined;
    api.models().subscribe({ error: (e) => (err = e) });
    http.expectOne('/api/models').error(new ProgressEvent('error'), { status: 0 });
    expect(err?.title).toBe('Backend unreachable');
  });

  it('requests model metrics with an encoded name and builds graph URLs under /api', () => {
    api.modelMetrics('knn').subscribe();
    http.expectOne('/api/models/knn/metrics').flush({});
    expect(api.graphUrl('/graphs/mandatory/graph_01.png')).toBe('/api/graphs/mandatory/graph_01.png');
  });
});
