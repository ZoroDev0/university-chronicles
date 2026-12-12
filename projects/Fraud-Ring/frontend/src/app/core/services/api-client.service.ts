import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AlgorithmComparisonResponse,
  AlgorithmExecutionResponse,
  AlgorithmType,
  ApiResponse,
  BenchmarkAcceptedResponse,
  BenchmarkComparisonResponse,
  BenchmarkResultsResponse,
  BenchmarkStatusResponse,
  ComponentSummaryDto,
  DatasetComponentAnalytics,
  DatasetDetail,
  DatasetOriginCategory,
  DatasetSortProperty,
  DatasetStatistics,
  DatasetStatus,
  DatasetSummary,
  ExperimentDetail,
  GenerateSyntheticRequest,
  GraphEdgeDto,
  GraphNodeDto,
  GraphPreviewResponse,
  GraphProfile,
  GraphSummary,
  HealthResponse,
  ImportErrorItem,
  ImportStatusResponse,
  IncrementalAnalyticsRow,
  IncrementalSimulationResponse,
  OverviewAnalytics,
  PagedApiResponse,
  QualityReportResponse,
  ReportDetail,
  ReportSummary,
  ScalingPoint,
  SortDirection,
  SubgraphResponse,
  SystemEnvironmentInfo,
  UpdateDatasetRequest,
  UploadInspectionResponse,
  ValidateImportRequest,
  ValidationPreviewResponse,
  ValidationSummaryDto,
} from '../models/api.models';

export type SubgraphMode = 'TOP_COMPONENTS' | 'COMPONENT' | 'SAMPLE' | 'ISOLATED';

export interface DownloadedFile {
  blob: Blob;
  filename: string;
}

/**
 * Typed data-access layer for the Spring Boot /api/v1 controllers and /actuator/health.
 * Every method mirrors one controller handler (path, verb, params, body). Errors are
 * normalized centrally by apiErrorInterceptor; nothing here substitutes fallback data.
 */
@Injectable({ providedIn: 'root' })
export class ApiClientService {
  private readonly http = inject(HttpClient);
  readonly base = environment.apiBaseUrl;
  private readonly actuatorBase = environment.actuatorBaseUrl;

  // ---------------------------------------------------------------- Datasets (DatasetController)

  listDatasets(params: {
    originCategory?: DatasetOriginCategory | '';
    graphProfile?: GraphProfile | '';
    status?: DatasetStatus | '';
    search?: string;
    page?: number;
    size?: number;
    sort?: DatasetSortProperty;
    direction?: SortDirection;
  } = {}): Observable<PagedApiResponse<DatasetSummary>> {
    let hp = new HttpParams();
    if (params.originCategory) hp = hp.set('originCategory', params.originCategory);
    if (params.graphProfile) hp = hp.set('graphProfile', params.graphProfile);
    if (params.status) hp = hp.set('status', params.status);
    if (params.search?.trim()) hp = hp.set('search', params.search.trim());
    if (params.page !== undefined) hp = hp.set('page', params.page);
    if (params.size !== undefined) hp = hp.set('size', params.size);
    if (params.sort) hp = hp.set('sort', `${params.sort},${params.direction ?? 'desc'}`);
    return this.http.get<PagedApiResponse<DatasetSummary>>(`${this.base}/datasets`, { params: hp });
  }

  getDataset(datasetId: string): Observable<DatasetDetail> {
    return this.unwrap(this.http.get<ApiResponse<DatasetDetail>>(`${this.base}/datasets/${datasetId}`));
  }

  updateDataset(datasetId: string, req: UpdateDatasetRequest): Observable<DatasetDetail> {
    return this.unwrap(this.http.patch<ApiResponse<DatasetDetail>>(`${this.base}/datasets/${datasetId}`, req));
  }

  deleteDataset(datasetId: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/datasets/${datasetId}`);
  }

  getDatasetStatistics(datasetId: string): Observable<DatasetStatistics> {
    return this.unwrap(this.http.get<ApiResponse<DatasetStatistics>>(`${this.base}/datasets/${datasetId}/statistics`));
  }

  getQualityReport(datasetId: string): Observable<QualityReportResponse> {
    return this.unwrap(
      this.http.get<ApiResponse<QualityReportResponse>>(`${this.base}/datasets/${datasetId}/quality-report`)
    );
  }

  listImportHistory(datasetId: string): Observable<ImportStatusResponse[]> {
    return this.unwrap(this.http.get<ApiResponse<ImportStatusResponse[]>>(`${this.base}/datasets/${datasetId}/imports`));
  }

  previewGraph(datasetId: string, limit = 50): Observable<GraphPreviewResponse> {
    const hp = new HttpParams().set('limit', limit);
    return this.unwrap(
      this.http.get<ApiResponse<GraphPreviewResponse>>(`${this.base}/datasets/${datasetId}/preview`, { params: hp })
    );
  }

  generateSyntheticDataset(req: GenerateSyntheticRequest): Observable<DatasetDetail> {
    return this.unwrap(this.http.post<ApiResponse<DatasetDetail>>(`${this.base}/datasets/generate`, req));
  }

  // ---------------------------------------------------------------- Ingestion (DatasetController /imports)

  uploadImportFile(
    file: File,
    options: { format?: string; hasHeader?: boolean; delimiter?: string } = {}
  ): Observable<UploadInspectionResponse> {
    const formData = new FormData();
    formData.append('file', file);
    let hp = new HttpParams();
    if (options.format) hp = hp.set('format', options.format);
    if (options.hasHeader !== undefined) hp = hp.set('hasHeader', options.hasHeader);
    if (options.delimiter) hp = hp.set('delimiter', options.delimiter);
    return this.unwrap(
      this.http.post<ApiResponse<UploadInspectionResponse>>(`${this.base}/datasets/imports/upload`, formData, {
        params: hp,
      })
    );
  }

  validateImport(importId: string, req: ValidateImportRequest): Observable<ValidationPreviewResponse> {
    return this.unwrap(
      this.http.post<ApiResponse<ValidationPreviewResponse>>(`${this.base}/datasets/imports/${importId}/validate`, req)
    );
  }

  commitImport(importId: string): Observable<ImportStatusResponse> {
    return this.unwrap(
      this.http.post<ApiResponse<ImportStatusResponse>>(`${this.base}/datasets/imports/${importId}/commit`, null)
    );
  }

  getImportStatus(importId: string): Observable<ImportStatusResponse> {
    return this.unwrap(this.http.get<ApiResponse<ImportStatusResponse>>(`${this.base}/datasets/imports/${importId}/status`));
  }

  getImportErrors(importId: string, page = 0, size = 50): Observable<PagedApiResponse<ImportErrorItem>> {
    const hp = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PagedApiResponse<ImportErrorItem>>(`${this.base}/datasets/imports/${importId}/errors`, {
      params: hp,
    });
  }

  // ---------------------------------------------------------------- Graph explorer (GraphExplorerController)

  getGraphSummary(datasetId: string): Observable<GraphSummary> {
    return this.unwrap(this.http.get<ApiResponse<GraphSummary>>(`${this.base}/datasets/${datasetId}/graph/summary`));
  }

  listGraphNodes(
    datasetId: string,
    opts: { search?: string; nodeType?: string; isolatedOnly?: boolean; minDegree?: number; page?: number; size?: number } = {}
  ): Observable<PagedApiResponse<GraphNodeDto>> {
    let hp = new HttpParams();
    if (opts.search?.trim()) hp = hp.set('search', opts.search.trim());
    if (opts.nodeType) hp = hp.set('nodeType', opts.nodeType);
    if (opts.isolatedOnly !== undefined) hp = hp.set('isolatedOnly', opts.isolatedOnly);
    if (opts.minDegree !== undefined) hp = hp.set('minDegree', opts.minDegree);
    if (opts.page !== undefined) hp = hp.set('page', opts.page);
    if (opts.size !== undefined) hp = hp.set('size', opts.size);
    return this.http.get<PagedApiResponse<GraphNodeDto>>(`${this.base}/datasets/${datasetId}/graph/nodes`, { params: hp });
  }

  listGraphEdges(
    datasetId: string,
    opts: { relationshipType?: string; nodeId?: string; includeDuplicates?: boolean; page?: number; size?: number } = {}
  ): Observable<PagedApiResponse<GraphEdgeDto>> {
    let hp = new HttpParams();
    if (opts.relationshipType) hp = hp.set('relationshipType', opts.relationshipType);
    if (opts.nodeId) hp = hp.set('nodeId', opts.nodeId);
    if (opts.includeDuplicates !== undefined) hp = hp.set('includeDuplicates', opts.includeDuplicates);
    if (opts.page !== undefined) hp = hp.set('page', opts.page);
    if (opts.size !== undefined) hp = hp.set('size', opts.size);
    return this.http.get<PagedApiResponse<GraphEdgeDto>>(`${this.base}/datasets/${datasetId}/graph/edges`, { params: hp });
  }

  getSubgraph(
    datasetId: string,
    opts: {
      mode?: SubgraphMode;
      componentRank?: number;
      relationshipType?: string;
      includeIsolated?: boolean;
      maxNodes?: number;
      maxEdges?: number;
    }
  ): Observable<SubgraphResponse> {
    let hp = new HttpParams();
    if (opts.mode) hp = hp.set('mode', opts.mode);
    if (opts.componentRank !== undefined) hp = hp.set('componentRank', opts.componentRank);
    if (opts.relationshipType) hp = hp.set('relationshipType', opts.relationshipType);
    if (opts.includeIsolated !== undefined) hp = hp.set('includeIsolated', opts.includeIsolated);
    if (opts.maxNodes !== undefined) hp = hp.set('maxNodes', opts.maxNodes);
    if (opts.maxEdges !== undefined) hp = hp.set('maxEdges', opts.maxEdges);
    return this.unwrap(
      this.http.get<ApiResponse<SubgraphResponse>>(`${this.base}/datasets/${datasetId}/graph/subgraph`, { params: hp })
    );
  }

  getNeighborhood(
    datasetId: string,
    externalId: string,
    opts: { depth?: number; relationshipType?: string; maxNodes?: number } = {}
  ): Observable<SubgraphResponse> {
    let hp = new HttpParams().set('depth', opts.depth ?? 1);
    if (opts.maxNodes !== undefined) hp = hp.set('maxNodes', opts.maxNodes);
    if (opts.relationshipType) hp = hp.set('relationshipType', opts.relationshipType);
    return this.unwrap(
      this.http.get<ApiResponse<SubgraphResponse>>(
        `${this.base}/datasets/${datasetId}/graph/nodes/${encodeURIComponent(externalId)}/neighborhood`,
        { params: hp }
      )
    );
  }

  listComponents(datasetId: string, opts: { minSize?: number; page?: number; size?: number } = {}) {
    const hp = new HttpParams()
      .set('minSize', opts.minSize ?? 1)
      .set('page', opts.page ?? 0)
      .set('size', opts.size ?? 50);
    return this.http.get<PagedApiResponse<ComponentSummaryDto>>(`${this.base}/datasets/${datasetId}/graph/components`, {
      params: hp,
    });
  }

  listComponentMembers(datasetId: string, componentRank: number, page = 0, size = 50) {
    const hp = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PagedApiResponse<GraphNodeDto>>(
      `${this.base}/datasets/${datasetId}/graph/components/${componentRank}/members`,
      { params: hp }
    );
  }

  // ---------------------------------------------------------------- Algorithm lab (AlgorithmLabController)

  executeAlgorithm(req: {
    datasetId: string;
    algorithm: AlgorithmType;
    includeTrace: boolean;
    persistResults: boolean;
  }): Observable<AlgorithmExecutionResponse> {
    return this.unwrap(this.http.post<ApiResponse<AlgorithmExecutionResponse>>(`${this.base}/algorithms/execute`, req));
  }

  compareAlgorithms(req: {
    datasetId: string;
    includeBaselineIfSmall: boolean;
    persistResults: boolean;
  }): Observable<AlgorithmComparisonResponse> {
    return this.unwrap(this.http.post<ApiResponse<AlgorithmComparisonResponse>>(`${this.base}/algorithms/compare`, req));
  }

  getExperiment(experimentId: string): Observable<ExperimentDetail> {
    return this.unwrap(this.http.get<ApiResponse<ExperimentDetail>>(`${this.base}/algorithms/experiments/${experimentId}`));
  }

  listExperimentComponents(experimentId: string, page = 0, size = 50) {
    const hp = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PagedApiResponse<ComponentSummaryDto>>(
      `${this.base}/algorithms/experiments/${experimentId}/components`,
      { params: hp }
    );
  }

  revalidateExperiment(experimentId: string): Observable<ValidationSummaryDto> {
    return this.unwrap(
      this.http.post<ApiResponse<ValidationSummaryDto>>(`${this.base}/algorithms/experiments/${experimentId}/validate`, null)
    );
  }

  // ---------------------------------------------------------------- Incremental (IncrementalController)

  simulateIncremental(req: {
    datasetId?: string;
    maxEdges?: number;
    vertices?: string[];
    edgeSequence?: { source: string; target: string; relationshipType?: string }[];
    compareWithRebuilds: boolean;
    persistExperiment: boolean;
  }): Observable<IncrementalSimulationResponse> {
    return this.unwrap(
      this.http.post<ApiResponse<IncrementalSimulationResponse>>(`${this.base}/incremental/simulate`, req)
    );
  }

  // ---------------------------------------------------------------- Benchmarks (BenchmarkController)

  /** Returns the HTTP 202 acceptance only — the run is queued, not finished. Poll getBenchmarkStatus. */
  startBenchmark(req: {
    datasetId: string;
    algorithms: AlgorithmType[];
    warmupIterations: number;
    measuredRepetitions: number;
    validateEveryRun: boolean;
  }): Observable<BenchmarkAcceptedResponse> {
    return this.unwrap(this.http.post<ApiResponse<BenchmarkAcceptedResponse>>(`${this.base}/benchmarks`, req));
  }

  listBenchmarks(page = 0, size = 20): Observable<PagedApiResponse<BenchmarkStatusResponse>> {
    const hp = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PagedApiResponse<BenchmarkStatusResponse>>(`${this.base}/benchmarks`, { params: hp });
  }

  getBenchmarkStatus(experimentId: string): Observable<BenchmarkStatusResponse> {
    return this.unwrap(this.http.get<ApiResponse<BenchmarkStatusResponse>>(`${this.base}/benchmarks/${experimentId}/status`));
  }

  getBenchmarkResults(experimentId: string): Observable<BenchmarkResultsResponse> {
    return this.unwrap(
      this.http.get<ApiResponse<BenchmarkResultsResponse>>(`${this.base}/benchmarks/${experimentId}/results`)
    );
  }

  compareBenchmarks(experimentIds: string[]): Observable<BenchmarkComparisonResponse> {
    let hp = new HttpParams();
    for (const id of experimentIds) hp = hp.append('experimentIds', id);
    return this.unwrap(
      this.http.get<ApiResponse<BenchmarkComparisonResponse>>(`${this.base}/benchmarks/compare`, { params: hp })
    );
  }

  downloadBenchmarkCsv(experimentId: string): Observable<DownloadedFile> {
    return this.download(`${this.base}/benchmarks/${experimentId}/export.csv`, `benchmark-${experimentId}.csv`);
  }

  // ---------------------------------------------------------------- Analytics (AnalyticsController)

  getOverviewAnalytics(): Observable<OverviewAnalytics> {
    return this.unwrap(this.http.get<ApiResponse<OverviewAnalytics>>(`${this.base}/analytics/overview`));
  }

  getDatasetComponentAnalytics(datasetId: string): Observable<DatasetComponentAnalytics> {
    return this.unwrap(
      this.http.get<ApiResponse<DatasetComponentAnalytics>>(`${this.base}/analytics/datasets/${datasetId}/components`)
    );
  }

  getScalingAnalytics(
    environmentTarget?: string
  ): Observable<{ environmentFilter: string; points: ScalingPoint[]; epistemicNotice: string }> {
    let hp = new HttpParams();
    if (environmentTarget) hp = hp.set('environmentTarget', environmentTarget);
    return this.unwrap(
      this.http.get<ApiResponse<{ environmentFilter: string; points: ScalingPoint[]; epistemicNotice: string }>>(
        `${this.base}/analytics/scaling`,
        { params: hp }
      )
    );
  }

  getIncrementalAnalytics(): Observable<{ runs: IncrementalAnalyticsRow[]; epistemicNotice: string }> {
    return this.unwrap(
      this.http.get<ApiResponse<{ runs: IncrementalAnalyticsRow[]; epistemicNotice: string }>>(
        `${this.base}/analytics/incremental`
      )
    );
  }

  // ---------------------------------------------------------------- Reports (ReportController)

  generateReport(req: {
    title?: string;
    reportType: string;
    datasetId?: string | null;
    experimentId?: string | null;
    format: string;
  }): Observable<ReportDetail> {
    return this.unwrap(this.http.post<ApiResponse<ReportDetail>>(`${this.base}/reports`, req));
  }

  listReports(page = 0, size = 20): Observable<PagedApiResponse<ReportSummary>> {
    const hp = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PagedApiResponse<ReportSummary>>(`${this.base}/reports`, { params: hp });
  }

  getReport(reportId: string): Observable<ReportDetail> {
    return this.unwrap(this.http.get<ApiResponse<ReportDetail>>(`${this.base}/reports/${reportId}`));
  }

  downloadReport(reportId: string): Observable<DownloadedFile> {
    return this.download(`${this.base}/reports/${reportId}/download`, `report-${reportId}`);
  }

  // ---------------------------------------------------------------- System (SystemController + actuator)

  getSystemEnvironment(): Observable<SystemEnvironmentInfo> {
    return this.unwrap(this.http.get<ApiResponse<SystemEnvironmentInfo>>(`${this.base}/system/environment`));
  }

  /** Actuator health. HTTP 503 + {status: DOWN} is surfaced as an ApiProblemError with raw.status. */
  getHealth(): Observable<HealthResponse> {
    return this.http.get<HealthResponse>(`${this.actuatorBase}/health`);
  }

  // ---------------------------------------------------------------- helpers

  private unwrap<T>(source: Observable<ApiResponse<T>>): Observable<T> {
    return source.pipe(map((r) => r.data));
  }

  private download(url: string, fallbackName: string): Observable<DownloadedFile> {
    return this.http.get(url, { observe: 'response', responseType: 'blob' }).pipe(
      map((res: HttpResponse<Blob>) => ({
        blob: res.body ?? new Blob([]),
        filename: filenameFrom(res.headers.get('Content-Disposition')) ?? fallbackName,
      }))
    );
  }
}

export function filenameFrom(disposition: string | null): string | null {
  if (!disposition) return null;
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
  return match ? decodeURIComponent(match[1].trim()) : null;
}

/** Triggers a browser download for a blob that was fetched (and error-checked) via HttpClient. */
export function saveDownloadedFile(file: DownloadedFile): void {
  const url = URL.createObjectURL(file.blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
