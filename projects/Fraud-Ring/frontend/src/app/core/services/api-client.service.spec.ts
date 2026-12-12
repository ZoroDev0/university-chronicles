import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { apiErrorInterceptor } from '../http/api-error.interceptor';
import { ApiProblemError } from '../models/api.models';
import { ApiClientService, DownloadedFile, filenameFrom } from './api-client.service';
import { ConnectionService } from './connection.service';

describe('ApiClientService', () => {
  let service: ApiClientService;
  let httpMock: HttpTestingController;
  let conn: ConnectionService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([apiErrorInterceptor])), provideHttpClientTesting()],
    });
    service = TestBed.inject(ApiClientService);
    httpMock = TestBed.inject(HttpTestingController);
    conn = TestBed.inject(ConnectionService);
  });

  afterEach(() => httpMock.verify());

  it('unwraps ApiResponse envelopes and marks the API reachable', () => {
    let name = '';
    service.getDataset('ds-1').subscribe((ds) => (name = ds.name));
    const req = httpMock.expectOne('/api/v1/datasets/ds-1');
    expect(req.request.method).toBe('GET');
    req.flush({ data: { id: 'ds-1', name: 'Synthetic Clusters' }, meta: { timestamp: 't', requestId: 'r' } });
    expect(name).toBe('Synthetic Clusters');
    expect(conn.state()).toBe('online');
  });

  it('sends server-side search, filters, pagination and sort for the dataset registry', () => {
    service
      .listDatasets({ search: '  ring ', status: 'READY', originCategory: '', page: 2, size: 20, sort: 'nodeCount', direction: 'asc' })
      .subscribe();
    const req = httpMock.expectOne((r) => r.url === '/api/v1/datasets');
    expect(req.request.params.get('search')).toBe('ring');
    expect(req.request.params.get('status')).toBe('READY');
    expect(req.request.params.has('originCategory')).toBe(false);
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('size')).toBe('20');
    expect(req.request.params.get('sort')).toBe('nodeCount,asc');
    req.flush({ data: [], page: { number: 2, size: 20, totalElements: 0, totalPages: 0 }, meta: {} });
  });

  it('uses PATCH for provenance edits and DELETE for removal', () => {
    service.updateDataset('ds-1', { publisher: 'P' }).subscribe();
    const patch = httpMock.expectOne('/api/v1/datasets/ds-1');
    expect(patch.request.method).toBe('PATCH');
    expect(patch.request.body).toEqual({ publisher: 'P' });
    patch.flush({ data: { id: 'ds-1' }, meta: {} });

    service.deleteDataset('ds-1').subscribe();
    const del = httpMock.expectOne('/api/v1/datasets/ds-1');
    expect(del.request.method).toBe('DELETE');
    del.flush(null, { status: 204, statusText: 'No Content' });
  });

  it('normalizes ProblemDetail errors through the interceptor (409 conflict)', () => {
    let captured: ApiProblemError | null = null;
    service.deleteDataset('ds-2').subscribe({ error: (e: ApiProblemError) => (captured = e) });
    httpMock
      .expectOne('/api/v1/datasets/ds-2')
      .flush({ title: 'Conflict', detail: 'Dataset has active experiments.', requestId: 'req_409' }, { status: 409, statusText: 'Conflict' });
    expect(captured).toBeTruthy();
    expect(captured!.status).toBe(409);
    expect(captured!.kind).toBe('conflict');
    expect(captured!.detail).toBe('Dataset has active experiments.');
    expect(captured!.requestId).toBe('req_409');
    expect(conn.state()).toBe('online');
  });

  it('reports network failure as unreachable and flags the connection offline', () => {
    let captured: ApiProblemError | null = null;
    service.getOverviewAnalytics().subscribe({ error: (e: ApiProblemError) => (captured = e) });
    httpMock.expectOne('/api/v1/analytics/overview').error(new ProgressEvent('error'), { status: 0, statusText: '' });
    expect(captured!.unreachable).toBe(true);
    expect(captured!.kind).toBe('network');
    expect(conn.state()).toBe('offline');
  });

  it('downloads files as blobs and takes the filename from Content-Disposition', () => {
    let file: DownloadedFile | null = null;
    service.downloadReport('rep-9').subscribe((f) => (file = f));
    const req = httpMock.expectOne('/api/v1/reports/rep-9/download');
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob(['# report']), { headers: { 'Content-Disposition': 'attachment; filename="report-rep-9.md"' } });
    expect(file!.filename).toBe('report-rep-9.md');
  });

  it('decodes JSON error bodies returned for blob downloads', async () => {
    const result = new Promise<ApiProblemError>((resolve) =>
      service.downloadBenchmarkCsv('exp-1').subscribe({ error: (e: ApiProblemError) => resolve(e) })
    );
    httpMock
      .expectOne('/api/v1/benchmarks/exp-1/export.csv')
      .flush(new Blob([JSON.stringify({ title: 'Not Found', detail: 'Experiment not found: exp-1' })], { type: 'application/json' }), {
        status: 404,
        statusText: 'Not Found',
      });
    const err = await result;
    expect(err.status).toBe(404);
    expect(err.detail).toBe('Experiment not found: exp-1');
  });

  it('parses quoted and RFC 5987 filenames', () => {
    expect(filenameFrom('attachment; filename="a b.csv"')).toBe('a b.csv');
    expect(filenameFrom("attachment; filename*=UTF-8''r%C3%A9sum%C3%A9.md")).toBe('résumé.md');
    expect(filenameFrom(null)).toBeNull();
  });
});
