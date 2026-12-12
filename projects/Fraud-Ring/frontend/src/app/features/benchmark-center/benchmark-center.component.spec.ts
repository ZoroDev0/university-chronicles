import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { importProvidersFrom } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { APP_ICONS } from '../../core/icons/app-icons';
import { apiErrorInterceptor } from '../../core/http/api-error.interceptor';
import { BenchmarkStatusResponse } from '../../core/models/api.models';
import { BenchmarkCenterComponent, POLL_INTERVAL_MS } from './benchmark-center.component';

const status = (id: string, s: BenchmarkStatusResponse['status'], done = 0): BenchmarkStatusResponse => ({
  experimentId: id,
  datasetId: 'd',
  datasetName: 'Dataset',
  status: s,
  completedMeasuredRuns: done,
  totalPlannedMeasuredRuns: 6,
  createdAt: '2026-01-01T00:00:00Z',
});

describe('BenchmarkCenterComponent polling', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({
      imports: [BenchmarkCenterComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
        importProvidersFrom(LucideAngularModule.pick(APP_ICONS)),
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function create() {
    const fixture = TestBed.createComponent(BenchmarkCenterComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('polls only active experiments, keeps polling after a failed check, and loads results when completed', () => {
    const fixture = create();
    const cmp = fixture.componentInstance;
    http
      .expectOne((r) => r.url === '/api/v1/benchmarks')
      .flush({ data: [status('run-1', 'RUNNING', 2), status('done-1', 'FAILED')], page: { number: 0, size: 12, totalElements: 2, totalPages: 1 }, meta: {} });
    cmp.select('run-1');

    // Tick 1: status check fails (server error) — the experiment must stay tracked.
    vi.advanceTimersByTime(POLL_INTERVAL_MS);
    http.expectOne('/api/v1/benchmarks/run-1/status').flush({ title: 'Error', detail: 'temporary' }, { status: 500, statusText: 'Error' });
    http.expectNone('/api/v1/benchmarks/done-1/status');
    expect(cmp.pollErrors()['run-1']?.detail).toBe('temporary');
    expect(cmp.activeJobs().length).toBe(1);

    // Tick 2: progress.
    vi.advanceTimersByTime(POLL_INTERVAL_MS);
    http.expectOne('/api/v1/benchmarks/run-1/status').flush({ data: status('run-1', 'RUNNING', 4), meta: {} });
    expect(cmp.pollErrors()['run-1']).toBeUndefined();
    expect(cmp.jobs().find((j) => j.experimentId === 'run-1')?.completedMeasuredRuns).toBe(4);

    // Tick 3: completed → results requested for the selected run, polling stops.
    vi.advanceTimersByTime(POLL_INTERVAL_MS);
    http.expectOne('/api/v1/benchmarks/run-1/status').flush({ data: status('run-1', 'COMPLETED', 6), meta: {} });
    http.expectOne('/api/v1/benchmarks/run-1/results').flush({ data: { experimentId: 'run-1', summaries: [], rawRuns: [] }, meta: {} });
    expect(cmp.activeJobs().length).toBe(0);
    vi.advanceTimersByTime(POLL_INTERVAL_MS * 3);
    http.expectNone((r) => r.url.endsWith('/status'));
    http.verify();
  });

  it('never overlaps status requests while one is still in flight', () => {
    const fixture = create();
    http
      .expectOne((r) => r.url === '/api/v1/benchmarks')
      .flush({ data: [status('slow', 'QUEUED')], page: { number: 0, size: 12, totalElements: 1, totalPages: 1 }, meta: {} });
    vi.advanceTimersByTime(POLL_INTERVAL_MS);
    const pending = http.expectOne('/api/v1/benchmarks/slow/status');
    vi.advanceTimersByTime(POLL_INTERVAL_MS * 3); // ticks while the first request is unanswered
    http.expectNone('/api/v1/benchmarks/slow/status');
    pending.flush({ data: status('slow', 'RUNNING', 1), meta: {} });
    expect(fixture.componentInstance.jobs()[0].status).toBe('RUNNING');
  });

  it('shows the server problem when the queue is full (429) and re-enables submission', () => {
    const fixture = create();
    const cmp = fixture.componentInstance;
    http.expectOne((r) => r.url === '/api/v1/benchmarks').flush({ data: [], page: { number: 0, size: 12, totalElements: 0, totalPages: 0 }, meta: {} });
    cmp.state.datasets.set([
      {
        id: 'd', name: 'D', slug: 'd', originCategory: 'SYNTHETIC', graphProfile: 'SYNTHETIC_UNDIRECTED', directionality: 'UNDIRECTED',
        projectionModeForUndirectedAnalysis: null, status: 'READY', originalSource: '', publisher: '', licence: '', nodeCount: 10, edgeCount: 9,
        isolatedNodeCount: 0, duplicateCount: 0, invalidRecordCount: 0, activeExperimentCount: 0, importDate: null, createdAt: '',
      },
    ]);
    cmp.state.setActiveDatasetId('d');
    cmp.start();
    expect(cmp.submitting()).toBe(true);
    cmp.start(); // duplicate click ignored
    const req = http.expectOne((r) => r.method === 'POST' && r.url === '/api/v1/benchmarks');
    expect(req.request.body.algorithms).toEqual(['DFS', 'BFS', 'DSU']);
    req.flush({ title: 'Too Many Requests', detail: 'Benchmark queue is full.' }, { status: 429, statusText: 'Too Many Requests' });
    expect(cmp.submitting()).toBe(false);
    expect(cmp.submitError()?.status).toBe(429);
  });
});
