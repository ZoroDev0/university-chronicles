import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { apiErrorInterceptor } from '../http/api-error.interceptor';
import { DatasetSummary } from '../models/api.models';
import { WorkspaceStateService } from './workspace-state.service';

function ds(id: string, status: DatasetSummary['status'] = 'READY'): DatasetSummary {
  return {
    id,
    name: id,
    slug: id,
    originCategory: 'SYNTHETIC',
    graphProfile: 'SYNTHETIC_UNDIRECTED',
    directionality: 'UNDIRECTED',
    projectionModeForUndirectedAnalysis: 'NATIVE_UNDIRECTED',
    status,
    originalSource: 's',
    publisher: 'p',
    licence: 'l',
    nodeCount: 10,
    edgeCount: 9,
    isolatedNodeCount: 0,
    duplicateCount: 0,
    invalidRecordCount: 0,
    activeExperimentCount: 0,
    importDate: null,
    createdAt: '2026-01-01T00:00:00Z',
  };
}

describe('WorkspaceStateService', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([apiErrorInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const flushList = (items: DatasetSummary[], total = items.length) =>
    http
      .expectOne((r) => r.url === '/api/v1/datasets')
      .flush({ data: items, page: { number: 0, size: 100, totalElements: total, totalPages: 1 }, meta: {} });

  it('loads the unfiltered context and selects the first READY dataset', () => {
    const state = TestBed.inject(WorkspaceStateService);
    state.refreshDatasets();
    expect(state.datasetsStatus()).toBe('loading');
    flushList([ds('a', 'STAGING'), ds('b'), ds('c')]);
    expect(state.datasetsStatus()).toBe('ready');
    expect(state.activeDatasetId()).toBe('b');
    expect(state.activeDataset()?.id).toBe('b');
  });

  it('keeps a stored active dataset that still exists', () => {
    localStorage.setItem('fraudring.activeDatasetId', 'c');
    const state = TestBed.inject(WorkspaceStateService);
    state.refreshDatasets();
    flushList([ds('b'), ds('c')]);
    expect(state.activeDatasetId()).toBe('c');
  });

  it('replaces a stored id that was deleted', () => {
    localStorage.setItem('fraudring.activeDatasetId', 'gone');
    const state = TestBed.inject(WorkspaceStateService);
    state.refreshDatasets();
    flushList([ds('b')]);
    expect(state.activeDatasetId()).toBe('b');
  });

  it('records an error instead of an endless loading state', () => {
    const state = TestBed.inject(WorkspaceStateService);
    state.refreshDatasets();
    http.expectOne((r) => r.url === '/api/v1/datasets').flush({ title: 'Boom', detail: 'db down' }, { status: 500, statusText: 'Error' });
    expect(state.datasetsStatus()).toBe('error');
    expect(state.datasetsError()?.detail).toBe('db down');
  });

  it('persists the active dataset choice', () => {
    const state = TestBed.inject(WorkspaceStateService);
    state.setActiveDatasetId('x');
    expect(localStorage.getItem('fraudring.activeDatasetId')).toBe('x');
  });
});
