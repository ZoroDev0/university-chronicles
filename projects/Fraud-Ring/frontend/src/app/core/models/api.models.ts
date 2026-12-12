// ============================================================================
// Strict TypeScript Models matching Backend /api/v1 Java Record DTOs 1:1
// ============================================================================

export type DatasetOriginCategory = 'PUBLIC_RESEARCH' | 'SYNTHETIC' | 'USER_IMPORTED';
export type GraphProfile =
  | 'ACCOUNT_RELATIONSHIP'
  | 'TRANSACTION_FLOW'
  | 'TRUST_NETWORK'
  | 'DEVICE_SHARING'
  | 'PAYMENT_INSTRUMENT'
  | 'SYNTHETIC_UNDIRECTED';
export type GraphDirectionality = 'DIRECTED' | 'UNDIRECTED';
export type ProjectionMode = 'NATIVE_UNDIRECTED' | 'UNDIRECTED_PROJECTION';
export type DatasetStatus = 'DRAFT' | 'STAGING' | 'VALIDATING' | 'READY' | 'FAILED' | 'ARCHIVED';
export type AlgorithmType = 'DFS' | 'BFS' | 'DSU' | 'BASELINE';
export type ExperimentStatus = 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'INTERRUPTED';
export type TopologyType =
  | 'ISOLATED_VERTICES'
  | 'SINGLE_LARGE_COMPONENT'
  | 'MULTIPLE_DISCONNECTED_CLUSTERS'
  | 'SPARSE_RANDOM'
  | 'DENSE_GRAPH'
  | 'STAR'
  | 'LONG_CHAIN'
  | 'MIXED_REALISTIC';

export interface ResponseMeta {
  timestamp: string;
  requestId: string;
}

export interface ApiResponse<T> {
  data: T;
  meta: ResponseMeta;
}

export interface PageMeta {
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface PagedApiResponse<T> {
  data: T[];
  page: PageMeta;
  meta: ResponseMeta;
}

export type ApiProblemKind = 'network' | 'validation' | 'auth' | 'not-found' | 'conflict' | 'rate-limited' | 'server' | 'client';

/** Normalized error produced by apiErrorInterceptor for every failed backend call. */
export interface ApiProblemError {
  status: number;
  title: string;
  detail: string;
  requestId?: string;
  fieldErrors?: { field: string; message: string }[];
  unreachable?: boolean;
  kind?: ApiProblemKind;
  raw?: Record<string, unknown>;
}

export type DatasetSortProperty = 'createdAt' | 'name' | 'nodeCount' | 'edgeCount' | 'status';
export type SortDirection = 'asc' | 'desc';

// --- Datasets & Ingestion ---

export interface DatasetSummary {
  id: string;
  name: string;
  slug: string;
  originCategory: DatasetOriginCategory;
  graphProfile: GraphProfile;
  directionality: GraphDirectionality;
  projectionModeForUndirectedAnalysis: ProjectionMode | string | null;
  status: DatasetStatus;
  originalSource: string;
  publisher: string;
  licence: string;
  nodeCount: number;
  edgeCount: number;
  isolatedNodeCount: number;
  duplicateCount: number;
  invalidRecordCount: number;
  activeExperimentCount: number;
  importDate: string | null;
  createdAt: string;
}

export interface UpdateDatasetRequest {
  name?: string;
  originalSource?: string;
  sourceUrl?: string;
  publisher?: string;
  licence?: string;
  attribution?: string;
  transformationDescription?: string;
}

export interface GraphPreviewResponse {
  datasetId: string;
  totalVertices: number;
  totalEdges: number;
  truncated: boolean;
  nodes: { nodeIndex: number; externalId: string; nodeType: string; degree: number; sourceLabel: string | null }[];
  edges: {
    id: number;
    sourceNodeIndex: number;
    targetNodeIndex: number;
    sourceExternalId: string;
    targetExternalId: string;
    relationshipType: string;
    edgeSign: number | null;
    weight: number | null;
  }[];
}

/** GET /algorithms/experiments/{id} returns an untyped map; these keys are the stable subset used by the UI. */
export interface ExperimentDetail {
  id: string;
  datasetId: string;
  experimentType: string;
  status: ExperimentStatus;
  projectionMode?: string | null;
  configuration?: Record<string, unknown>;
  componentCount?: number | null;
  largestComponentSize?: number | null;
  correctnessVerified?: boolean | null;
  createdAt?: string;
  completedAt?: string | null;
  [key: string]: unknown;
}

export interface HealthResponse {
  status: string;
  components?: Record<string, { status?: string }>;
}

export interface IncrementalAnalyticsRow {
  experiment_id: string;
  dataset_name: string;
  algorithm: string;
  vertex_count: number;
  edge_count: number;
  component_count: number;
  execution_time_ns: number;
  dsu_successful_unions: number | null;
  dsu_redundant_unions: number | null;
  correctness_passed: boolean;
  created_at: string;
}

export interface DatasetDetail extends DatasetSummary {
  sourceUrl?: string | null;
  attribution: string;
  datasetVersion: string;
  schemaVersion: number;
  downloadDate?: string | null;
  originalFilename?: string | null;
  fileFormat?: string | null;
  fileChecksumSha256?: string | null;
  originalRecordCount: number;
  importedRecordCount: number;
  missingValueCount: number;
  transformationDescription: string;
  generatorSeed?: number | null;
  generatorVersion?: string | null;
  generatorConfig?: Record<string, unknown> | null;
  updatedAt: string;
  epistemicNotice: string;
}

export interface GenerateSyntheticRequest {
  name: string;
  vertexCount: number;
  targetEdgeCount: number;
  seed: number;
  topology: TopologyType;
  clusterCount: number;
  isolatedPercentage: number;
  duplicateEdgePercentage: number;
  relationshipTypeDistribution?: Record<string, number>;
}

export interface DatasetStatistics {
  datasetId: string;
  vertexCount: number;
  edgeCount: number;
  isolatedNodeCount: number;
  isolatedNodeRatio: number;
  minDegree: number;
  avgDegree: number;
  maxDegree: number;
  undirectedDensity: number;
  relationshipTypeCounts: Record<string, number>;
  nodeTypeCounts: Record<string, number>;
  signedPositiveEdges: number;
  signedNegativeEdges: number;
  unsignedEdges: number;
}

export interface UploadInspectionResponse {
  importId: string;
  datasetId: string;
  stage: string;
  originalFilename: string;
  detectedFormat: string;
  fileSizeBytes: number;
  fileChecksumSha256: string;
  inferredHeader: boolean;
  detectedColumns: string[];
  sampleRows: Record<string, string>[];
}

export interface ValidateImportRequest {
  datasetName: string;
  originCategory: DatasetOriginCategory;
  graphProfile: GraphProfile;
  directionality: GraphDirectionality;
  originalSource: string;
  sourceUrl?: string;
  publisher: string;
  licence: string;
  attribution: string;
  transformationDescription: string;
  sourceColumn: string;
  targetColumn: string;
  relationshipTypeColumn?: string;
  defaultRelationshipType?: string;
  edgeSignColumn?: string;
  deriveSignFromWeight?: boolean;
  weightColumn?: string;
  eventStepColumn?: string;
  nodeType?: string;
  hasHeader?: boolean;
  delimiter?: string;
  explicitIsolatedNodeIds?: string[];
}

export interface ImportErrorItem {
  id?: number | null;
  rowNumber: number;
  errorCode: string;
  severity: 'ERROR' | 'WARNING' | string;
  message: string;
  rawSnippet?: string | null;
}

export interface ValidationPreviewResponse {
  importId: string;
  datasetId: string;
  stage: string;
  totalSourceRows: number;
  acceptedRows: number;
  rejectedRows: number;
  duplicateDirectedRows: number;
  collapsedUndirectedEdges: number;
  selfLoopRows: number;
  missingIdentifierRows: number;
  malformedRows: number;
  uniqueNodes: number;
  isolatedNodes: number;
  estimatedQualityScore: number;
  projectionMode: string;
  warnings: string[];
  sampleErrors: ImportErrorItem[];
}

export interface ImportStatusResponse {
  importId: string;
  datasetId: string;
  stage: string;
  fileSizeBytes: number;
  acceptedRows: number;
  rejectedRows: number;
  duplicateRows: number;
  warnings: string[];
  startedAt: string;
  completedAt?: string | null;
}

export interface QualityReportResponse {
  datasetId: string;
  qualityScore: number;
  completenessScore: number;
  validityScore: number;
  uniquenessScore: number;
  formulaDescription: string;
  metricsBreakdown: Record<string, unknown>;
  generatedAt: string;
}

// --- Graph Explorer ---

export interface GraphSummary {
  datasetId: string;
  datasetName: string;
  graphProfile: string;
  directionality: GraphDirectionality;
  projectionMode: string;
  vertexCount: number;
  edgeCount: number;
  isolatedNodeCount: number;
  avgDegree: number;
  maxDegree: number;
  undirectedDensity: number;
  relationshipTypes: string[];
  latestVerifiedExperimentId?: string | null;
  verifiedComponentCount?: number | null;
  largestComponentSize?: number | null;
  epistemicNotice: string;
}

export interface GraphNodeDto {
  id: number;
  nodeIndex: number;
  externalId: string;
  nodeType: string;
  degree: number;
  inDegree: number;
  outDegree: number;
  sourceLabel?: string | null;
  componentRank?: number | null;
}

export interface GraphEdgeDto {
  id: number;
  sourceNodeIndex: number;
  targetNodeIndex: number;
  sourceExternalId: string;
  targetExternalId: string;
  relationshipType: string;
  edgeSign?: number | null;
  weight?: number | null;
  eventStep?: number | null;
  duplicate: boolean;
}

export interface SubgraphResponse {
  datasetId: string;
  mode: string;
  directionality: GraphDirectionality;
  projectionMode: string;
  totalVerticesInDataset: number;
  totalEdgesInDataset: number;
  returnedVertices: number;
  returnedEdges: number;
  truncated: boolean;
  nodes: GraphNodeDto[];
  edges: GraphEdgeDto[];
  metadata: Record<string, unknown>;
}

export interface ComponentSummaryDto {
  id: number;
  experimentId: string;
  componentRank: number;
  size: number;
  internalEdgeCount: number;
  density: number;
  representativeExternalId: string;
  sampleMemberIds: string[];
}

// --- Algorithm Lab ---

export interface AlgorithmMetricsDto {
  algorithm: AlgorithmType;
  executionTimeNs: number;
  executionTimeMs: number;
  vertexCount: number;
  undirectedEdgeCount: number;
  componentCount: number;
  visitedVertices: number;
  examinedEdges: number;
  queueOrStackOps: number;
  dsuFindOps: number;
  dsuUnionOps: number;
  dsuSuccessfulUnions: number;
  dsuRedundantUnions: number;
  threadAllocatedBytes?: number | null;
  estimatedAuxiliaryBytes: number;
  memoryMeasurementMethod: string;
}

export interface ValidationSummaryDto {
  valid: boolean;
  everyVertexInExactlyOneComponent: boolean;
  allEdgeEndpointsShareComponent: boolean;
  everyComponentInternallyReachable: boolean;
  isolatedVerticesAreSingletons: boolean;
  allAlgorithmsEquivalent: boolean;
  violations: string[];
}

export interface TraceStepDto {
  stepNumber: number;
  action: string;
  primaryVertex: number;
  primaryExternalId?: string | null;
  secondaryVertex: number;
  secondaryExternalId?: string | null;
  componentCountOrId: number;
  structureSnapshot: number[];
}

export interface AlgorithmExecutionResponse {
  experimentId?: string | null;
  datasetId: string;
  projectionMode: ProjectionMode;
  dbLoadTimeNs: number;
  graphBuildTimeNs: number;
  metrics: AlgorithmMetricsDto;
  componentCount: number;
  largestComponentSize: number;
  isolatedVertexCount: number;
  componentSizeDistribution: Record<string, number>;
  validation: ValidationSummaryDto;
  traceEvents: TraceStepDto[];
  traceTimingNote?: string | null;
  epistemicNotice: string;
  completedAt: string;
}

export interface AlgorithmComparisonResponse {
  experimentId?: string | null;
  datasetId: string;
  projectionMode: ProjectionMode;
  dbLoadTimeNs: number;
  graphBuildTimeNs: number;
  vertexCount: number;
  undirectedEdgeCount: number;
  componentCount: number;
  largestComponentSize: number;
  isolatedVertexCount: number;
  componentSizeDistribution: Record<string, number>;
  results: AlgorithmMetricsDto[];
  validation: ValidationSummaryDto;
  epistemicNotice: string;
  completedAt: string;
}

// --- Incremental Connectivity ---

export interface IncrementalStepOutcome {
  stepNumber: number;
  source: string;
  target: string;
  mergedComponents: boolean;
  dsuAction: string;
  componentCountAfter: number;
  dsuStepTimeNs: number;
  dfsRebuildTimeNs: number;
  bfsRebuildTimeNs: number;
  partitionsEquivalent: boolean;
}

export interface IncrementalSimulationResponse {
  experimentId?: string | null;
  vertexCount: number;
  totalInsertedEdges: number;
  initialComponentCount: number;
  finalComponentCount: number;
  totalDsuTimeNs: number;
  totalDfsRebuildTimeNs: number;
  totalBfsRebuildTimeNs: number;
  successfulUnions: number;
  redundantUnions: number;
  totalDsuUnionOps: number;
  allStepsVerifiedEquivalent: boolean;
  steps: IncrementalStepOutcome[];
  deletionLimitationNote: string;
  epistemicNotice: string;
}

// --- Benchmarks ---

export interface BenchmarkAcceptedResponse {
  experimentId: string;
  datasetId: string;
  status: ExperimentStatus;
  statusUrl: string;
  resultsUrl: string;
  csvExportUrl: string;
  queuedAt: string;
}

export interface BenchmarkStatusResponse {
  experimentId: string;
  datasetId: string;
  datasetName: string;
  status: ExperimentStatus;
  completedMeasuredRuns: number;
  totalPlannedMeasuredRuns: number;
  correctnessVerified?: boolean | null;
  errorMessage?: string | null;
  createdAt: string;
  startedAt?: string | null;
  completedAt?: string | null;
}

export interface RawBenchmarkRun {
  id: number;
  algorithm: string;
  repetitionNumber: number;
  warmup: boolean;
  vertexCount: number;
  edgeCount: number;
  componentCount: number;
  executionTimeNs: number;
  allocatedBytes?: number | null;
  estimatedStructureBytes?: number | null;
  memoryMeasurementMethod: string;
  visitedVertices?: number | null;
  examinedEdges?: number | null;
  queueOrStackOps?: number | null;
  dsuFindOps?: number | null;
  dsuUnionOps?: number | null;
  dsuSuccessfulUnions?: number | null;
  dsuRedundantUnions?: number | null;
  correctnessPassed: boolean;
  recordedAt: string;
}

export interface AlgorithmStatSummary {
  algorithm: string;
  measuredCount: number;
  medianTimeNs: number;
  iqrTimeNs: number;
  minTimeNs: number;
  maxTimeNs: number;
  p95TimeNs: number;
  medianAllocatedBytes?: number | null;
  estimatedStructureBytes?: number | null;
  memoryMeasurementMethod: string;
  allCorrect: boolean;
}

export interface BenchmarkResultsResponse {
  experimentId: string;
  datasetId: string;
  datasetName: string;
  status: ExperimentStatus;
  projectionMode: ProjectionMode;
  dbLoadTimeNs?: number | null;
  graphBuildTimeNs?: number | null;
  componentCount?: number | null;
  largestComponentSize?: number | null;
  isolatedComponentCount?: number | null;
  correctnessVerified?: boolean | null;
  configuration: Record<string, unknown>;
  environmentMetadata: Record<string, unknown>;
  summaries: AlgorithmStatSummary[];
  rawRuns: RawBenchmarkRun[];
  epistemicNotice: string;
  startedAt?: string | null;
  completedAt?: string | null;
}

export interface BenchmarkComparisonResponse {
  experiments: BenchmarkResultsResponse[];
  comparabilityWarnings: string[];
}

// --- Analytics & Reports ---

export interface OverviewAnalytics {
  totalDatasets: number;
  totalVertices: number;
  totalEdges: number;
  totalIsolatedVertices: number;
  totalVerifiedComponents: number;
  largestComponentSize: number;
  latestExperiment?: {
    id: string;
    datasetId: string;
    experimentType: string;
    status: string;
    createdAt: string;
  } | null;
  latestBenchmarkStatus?: {
    id: string;
    datasetId: string;
    status: string;
    completedAt: string;
  } | null;
  recentActivity: Array<{
    experiment_id: string;
    experiment_type: string;
    status: string;
    component_count: number | null;
    correctness_verified: boolean | null;
    created_at: string;
    dataset_id: string;
    dataset_name: string;
  }>;
  epistemicNotice: string;
}

export interface DatasetComponentAnalytics {
  datasetId: string;
  datasetName: string;
  originCategory: string;
  graphProfile: string;
  directionality: string;
  vertexCount: number;
  edgeCount: number;
  isolatedNodeCount: number;
  isolatedNodeRatio: number;
  minDegree: number;
  avgDegree: number;
  maxDegree: number;
  undirectedDensity: number;
  latestVerifiedExperimentId?: string | null;
  projectionMode?: string | null;
  componentCount?: number | null;
  largestComponentSize?: number | null;
  largestComponentShare?: number | null;
  sizeDistributionBuckets: Array<{ bucket: string; component_count: number; vertex_sum: number }>;
  topComponents: Array<{
    component_rank: number;
    size: number;
    internal_edge_count: number;
    density: number;
    representative: string;
  }>;
  epistemicNotice: string;
}

export interface ScalingPoint {
  experiment_id: string;
  dataset_id: string;
  dataset_name: string;
  graph_profile: string;
  projection_mode: string;
  environment_target: string;
  algorithm: string;
  vertex_count: number;
  edge_count: number;
  component_count: number;
  measured_runs: number;
  median_time_ns: number;
  min_time_ns: number;
  max_time_ns: number;
  median_allocated_bytes: number | null;
  estimated_structure_bytes: number | null;
}

export interface ReportSummary {
  id: string;
  title: string;
  reportType: string;
  datasetId?: string | null;
  experimentId?: string | null;
  format: string;
  checksumSha256: string;
  createdAt: string;
}

export interface ReportDetail extends ReportSummary {
  contentPayload: string;
}

export interface SystemEnvironmentInfo {
  environmentTarget: string;
  osName: string;
  osVersion: string;
  osArch: string;
  availableProcessors: number;
  totalPhysicalRamBytes: number;
  jvmMaxHeapBytes: number;
  javaVersion: string;
  javaVendor: string;
  jvmName: string;
  jvmArguments: string[];
  springBootVersion: string;
  postgresVersion: string;
  threadAllocatedBytesSupported: boolean;
  benchmarkWorkerConcurrency: number;
  benchmarkMaxQueuedJobs: number;
  explorerHardMaxNodes: number;
  explorerHardMaxEdges: number;
  epistemicNotice: string;
}
