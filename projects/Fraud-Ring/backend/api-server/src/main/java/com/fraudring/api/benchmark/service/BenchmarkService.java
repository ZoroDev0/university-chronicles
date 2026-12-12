package com.fraudring.api.benchmark.service;

import com.fraudring.api.algorithm.service.AlgorithmLabService;
import com.fraudring.api.benchmark.dto.BenchmarkDtos;
import com.fraudring.api.common.ApiExceptions;
import com.fraudring.api.config.AppProperties;
import com.fraudring.api.dataset.model.DatasetEntity;
import com.fraudring.api.dataset.model.DatasetStatus;
import com.fraudring.api.dataset.service.DatasetService;
import com.fraudring.api.experiment.model.BenchmarkRunEntity;
import com.fraudring.api.experiment.model.ExperimentEntity;
import com.fraudring.api.experiment.model.ExperimentStatus;
import com.fraudring.api.experiment.model.ExperimentType;
import com.fraudring.api.experiment.repository.BenchmarkRunRepository;
import com.fraudring.api.experiment.repository.ExperimentRepository;
import com.fraudring.api.graph.service.GraphMaterializationService;
import com.fraudring.api.system.service.RuntimeEnvironmentService;
import com.fraudring.core.algorithm.*;
import com.fraudring.core.model.AdjacencyListGraph;
import com.fraudring.core.model.ComponentPartition;
import com.fraudring.core.model.GraphDirectionality;
import com.fraudring.core.model.ProjectionMode;
import com.fraudring.core.validation.ComponentPartitionValidator;
import com.fraudring.core.validation.ValidationReport;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ThreadPoolExecutor;

/**
 * Async Benchmark Center service enforcing single-worker uncontended execution,
 * strict separation of DB loading / graph building / pure algorithm timing,
 * ThreadMXBean allocation capture, mathematical correctness verification, and raw CSV export.
 */
@Service
public class BenchmarkService {

    private static final Logger log = LoggerFactory.getLogger(BenchmarkService.class);

    private final DatasetService datasetService;
    private final GraphMaterializationService materializationService;
    private final AlgorithmLabService algorithmLabService;
    private final ExperimentRepository experimentRepository;
    private final BenchmarkRunRepository benchmarkRunRepository;
    private final RuntimeEnvironmentService environmentService;
    private final ThreadPoolExecutor benchmarkExecutor;
    private final AppProperties appProperties;
    private final TransactionTemplate txTemplate;

    public BenchmarkService(
            DatasetService datasetService,
            GraphMaterializationService materializationService,
            AlgorithmLabService algorithmLabService,
            ExperimentRepository experimentRepository,
            BenchmarkRunRepository benchmarkRunRepository,
            RuntimeEnvironmentService environmentService,
            @Qualifier("benchmarkExecutor") ThreadPoolExecutor benchmarkExecutor,
            AppProperties appProperties,
            PlatformTransactionManager txManager
    ) {
        this.datasetService = datasetService;
        this.materializationService = materializationService;
        this.algorithmLabService = algorithmLabService;
        this.experimentRepository = experimentRepository;
        this.benchmarkRunRepository = benchmarkRunRepository;
        this.environmentService = environmentService;
        this.benchmarkExecutor = benchmarkExecutor;
        this.appProperties = appProperties;
        this.txTemplate = new TransactionTemplate(txManager);
    }

    public BenchmarkDtos.BenchmarkAcceptedResponse submitBenchmark(BenchmarkDtos.StartBenchmarkRequest req) {
        DatasetEntity ds = datasetService.requireDataset(req.datasetId());
        if (ds.getStatus() != DatasetStatus.READY) {
            throw new ApiExceptions.BadRequestException(
                    "Dataset " + ds.getId() + " must be in READY status before benchmarking (current: " + ds.getStatus() + ").");
        }
        List<AlgorithmType> uniqueAlgos = req.algorithms().stream().distinct().toList();
        if (uniqueAlgos.contains(AlgorithmType.BASELINE)
                && ds.getNodeCount() > RepeatedReachabilityBaseline.DEFAULT_MAX_SAFE_VERTICES) {
            throw new ApiExceptions.BadRequestException(
                    "BASELINE algorithm cannot be benchmarked on V > "
                            + RepeatedReachabilityBaseline.DEFAULT_MAX_SAFE_VERTICES + " (dataset has V=" + ds.getNodeCount() + ").");
        }
        if (req.measuredRepetitions() > appProperties.getBenchmark().getMaxRepetitions()) {
            throw new ApiExceptions.BadRequestException(
                    "measuredRepetitions exceeds configured maximum of " + appProperties.getBenchmark().getMaxRepetitions());
        }
        if (req.warmupIterations() > appProperties.getBenchmark().getMaxWarmupIterations()) {
            throw new ApiExceptions.BadRequestException(
                    "warmupIterations exceeds configured maximum of " + appProperties.getBenchmark().getMaxWarmupIterations());
        }

        // Persist QUEUED experiment in its own committed transaction BEFORE submitting to async worker
        ExperimentEntity queued = txTemplate.execute(status -> {
            DatasetEntity managedDs = datasetService.requireDataset(req.datasetId());
            ProjectionMode mode = managedDs.getDirectionality() == GraphDirectionality.DIRECTED
                    ? ProjectionMode.UNDIRECTED_PROJECTION
                    : ProjectionMode.NATIVE_UNDIRECTED;

            ExperimentEntity exp = new ExperimentEntity();
            exp.setDataset(managedDs);
            exp.setDatasetSchemaVersion(managedDs.getSchemaVersion());
            exp.setExperimentType(ExperimentType.BENCHMARK_SUITE);
            exp.setStatus(ExperimentStatus.QUEUED);
            exp.setProjectionMode(mode);
            exp.setConfiguration(Map.of(
                    "algorithms", uniqueAlgos.stream().map(Enum::name).toList(),
                    "warmupIterations", req.warmupIterations(),
                    "measuredRepetitions", req.measuredRepetitions(),
                    "validateEveryRun", req.validateEveryRun()
            ));
            exp.setEnvironmentMetadata(environmentService.captureEnvironmentMetadata());
            return experimentRepository.saveAndFlush(exp);
        });

        UUID expId = Objects.requireNonNull(queued).getId();
        try {
            benchmarkExecutor.execute(() -> executeBenchmarkJob(expId, req.datasetId(), uniqueAlgos,
                    req.warmupIterations(), req.measuredRepetitions(), req.validateEveryRun()));
        } catch (RejectedExecutionException ex) {
            // Roll back QUEUED row so dataset lock is immediately released
            txTemplate.executeWithoutResult(s -> experimentRepository.deleteById(expId));
            throw new ApiExceptions.TooManyRequestsException(
                    "Benchmark worker queue is currently saturated (max queued jobs = "
                            + appProperties.getBenchmark().getMaxQueuedJobs() + "). Please retry shortly.");
        }

        log.info("Queued async benchmark experiment {} for dataset {} (algos={}, warmup={}, reps={})",
                expId, req.datasetId(), uniqueAlgos, req.warmupIterations(), req.measuredRepetitions());

        return new BenchmarkDtos.BenchmarkAcceptedResponse(
                expId,
                req.datasetId(),
                ExperimentStatus.QUEUED,
                "/api/v1/benchmarks/" + expId + "/status",
                "/api/v1/benchmarks/" + expId + "/results",
                "/api/v1/benchmarks/" + expId + "/export.csv",
                queued.getCreatedAt()
        );
    }

    private void executeBenchmarkJob(
            UUID experimentId,
            UUID datasetId,
            List<AlgorithmType> algorithms,
            int warmupIterations,
            int measuredRepetitions,
            boolean validateEveryRun
    ) {
        try {
            txTemplate.executeWithoutResult(s -> {
                ExperimentEntity exp = experimentRepository.findById(experimentId).orElseThrow();
                exp.setStatus(ExperimentStatus.RUNNING);
                exp.setStartedAt(Instant.now());
                experimentRepository.saveAndFlush(exp);
            });

            // 1. Load & materialize graph ONCE outside algorithm timing loop
            GraphMaterializationService.MaterializedGraph mat = materializationService.loadGraph(datasetId);
            AdjacencyListGraph graph = mat.graph();

            List<RecordedRun> recordedRuns = new ArrayList<>();
            Map<AlgorithmType, AlgorithmResult> referenceByAlgo = new EnumMap<>(AlgorithmType.class);
            boolean allCorrect = true;

            for (AlgorithmType algoType : algorithms) {
                ConnectedComponentsAlgorithm algo = AlgorithmLabService.resolveAlgorithm(algoType);

                // Warmup iterations (persisted with isWarmup=true so analysts can inspect full history)
                for (int w = 1; w <= warmupIterations; w++) {
                    AlgorithmLabService.TimedOutcome out = algorithmLabService.runTimedWithAllocation(algo, graph);
                    recordedRuns.add(new RecordedRun(algoType, w, true, out, true));
                }

                // Measured repetitions
                for (int r = 1; r <= measuredRepetitions; r++) {
                    AlgorithmLabService.TimedOutcome out = algorithmLabService.runTimedWithAllocation(algo, graph);
                    boolean runValid = true;
                    if (validateEveryRun || r == 1) {
                        ValidationReport rep = ComponentPartitionValidator.validatePartition(graph, out.result().partition());
                        runValid = rep.valid();
                        allCorrect &= runValid;
                    }
                    referenceByAlgo.putIfAbsent(algoType, out.result());
                    recordedRuns.add(new RecordedRun(algoType, r, false, out, runValid));
                }
            }

            // Cross-algorithm partition equivalence audit
            ValidationReport crossValidation = ComponentPartitionValidator.validateAllEquivalent(graph, referenceByAlgo);
            boolean finalValid = allCorrect && crossValidation.valid();
            ComponentPartition canonicalPartition = referenceByAlgo.values().iterator().next().partition();

            Map<String, Object> summaryByAlgo = buildSummaryMetricsMap(algorithms, recordedRuns);

            txTemplate.executeWithoutResult(s -> {
                ExperimentEntity exp = experimentRepository.findById(experimentId).orElseThrow();
                exp.setDbLoadTimeNs(mat.dbLoadTimeNs());
                exp.setGraphBuildTimeNs(mat.graphBuildTimeNs());
                exp.setCorrectnessVerified(finalValid);
                exp.setCorrectnessReport(Map.of(
                        "valid", finalValid,
                        "allAlgorithmsEquivalent", crossValidation.allAlgorithmsEquivalent(),
                        "violations", crossValidation.violations()
                ));
                exp.setComponentCount(canonicalPartition.componentCount());
                exp.setLargestComponentSize(canonicalPartition.largestComponentSize());
                exp.setIsolatedComponentCount(canonicalPartition.isolatedVertexCount());
                exp.setSummaryMetrics(summaryByAlgo);
                exp.setStatus(ExperimentStatus.COMPLETED);
                exp.setCompletedAt(Instant.now());
                experimentRepository.saveAndFlush(exp);

                for (RecordedRun rr : recordedRuns) {
                    ExecutionMetrics m = rr.outcome.result().metrics();
                    BenchmarkRunEntity entity = new BenchmarkRunEntity();
                    entity.setExperiment(exp);
                    entity.setAlgorithm(rr.algorithm.name());
                    entity.setRepetitionNumber(rr.repetitionNumber);
                    entity.setWarmup(rr.warmup);
                    entity.setVertexCount(m.vertexCount());
                    entity.setEdgeCount(m.undirectedEdgeCount());
                    entity.setComponentCount(m.componentCount());
                    entity.setExecutionTimeNs(m.executionTimeNs());
                    entity.setAllocatedBytes(rr.outcome.allocatedBytes());
                    entity.setEstimatedStructureBytes(m.estimatedAuxiliaryBytes());
                    entity.setMemoryMeasurementMethod(rr.outcome.memoryMethod());
                    entity.setVisitedVertices(m.visitedVertices());
                    entity.setExaminedEdges(m.examinedEdges());
                    entity.setQueueOrStackOps(m.queueOrStackOps());
                    entity.setDsuFindOps(m.dsuFindOps());
                    entity.setDsuUnionOps(m.dsuUnionOps());
                    entity.setDsuSuccessfulUnions(m.dsuSuccessfulUnions());
                    entity.setDsuRedundantUnions(m.dsuRedundantUnions());
                    entity.setCorrectnessPassed(rr.correct);
                    benchmarkRunRepository.save(entity);
                }

                algorithmLabService.persistComponentPartition(exp, graph, canonicalPartition);
            });

            log.info("Completed benchmark {} on dataset {} (V={}, E={}, valid={})",
                    experimentId, datasetId, graph.vertexCount(), graph.undirectedEdgeCount(), finalValid);
        } catch (Exception ex) {
            log.error("Benchmark experiment {} failed", experimentId, ex);
            txTemplate.executeWithoutResult(s -> experimentRepository.findById(experimentId).ifPresent(exp -> {
                exp.setStatus(ExperimentStatus.FAILED);
                exp.setErrorMessage(ex.getMessage() != null ? ex.getMessage() : ex.getClass().getSimpleName());
                exp.setCompletedAt(Instant.now());
                experimentRepository.saveAndFlush(exp);
            }));
        }
    }

    @Transactional(readOnly = true)
    public Page<BenchmarkDtos.BenchmarkStatusResponse> listBenchmarks(Pageable pageable) {
        return experimentRepository.findByExperimentTypeOrderByCreatedAtDesc(ExperimentType.BENCHMARK_SUITE, pageable)
                .map(this::toStatusResponse);
    }

    @Transactional(readOnly = true)
    public BenchmarkDtos.BenchmarkStatusResponse getStatus(UUID experimentId) {
        ExperimentEntity exp = requireExperiment(experimentId);
        return toStatusResponse(exp);
    }

    @Transactional(readOnly = true)
    public BenchmarkDtos.BenchmarkResultsResponse getResults(UUID experimentId) {
        ExperimentEntity exp = requireExperiment(experimentId);
        List<BenchmarkRunEntity> runs = benchmarkRunRepository
                .findByExperimentIdOrderByAlgorithmAscRepetitionNumberAsc(experimentId);

        List<BenchmarkDtos.RawRunDto> rawDtos = runs.stream()
                .map(r -> new BenchmarkDtos.RawRunDto(
                        r.getId(), r.getAlgorithm(), r.getRepetitionNumber(), r.isWarmup(),
                        r.getVertexCount(), r.getEdgeCount(), r.getComponentCount(),
                        r.getExecutionTimeNs(), r.getAllocatedBytes(), r.getEstimatedStructureBytes(),
                        r.getMemoryMeasurementMethod(), r.getVisitedVertices(), r.getExaminedEdges(),
                        r.getQueueOrStackOps(), r.getDsuFindOps(), r.getDsuUnionOps(),
                        r.getDsuSuccessfulUnions(), r.getDsuRedundantUnions(),
                        r.isCorrectnessPassed(), r.getRecordedAt()
                ))
                .toList();

        List<BenchmarkDtos.AlgorithmStatSummaryDto> summaries = computeSummariesFromEntities(runs);

        return new BenchmarkDtos.BenchmarkResultsResponse(
                exp.getId(),
                exp.getDataset().getId(),
                exp.getDataset().getName(),
                exp.getStatus(),
                exp.getProjectionMode(),
                exp.getDbLoadTimeNs(),
                exp.getGraphBuildTimeNs(),
                exp.getComponentCount(),
                exp.getLargestComponentSize(),
                exp.getIsolatedComponentCount(),
                exp.getCorrectnessVerified(),
                exp.getConfiguration(),
                exp.getEnvironmentMetadata(),
                summaries,
                rawDtos,
                DatasetService.EPISTEMIC_NOTICE,
                exp.getStartedAt(),
                exp.getCompletedAt()
        );
    }

    @Transactional(readOnly = true)
    public BenchmarkDtos.BenchmarkComparisonResponse compareBenchmarks(List<UUID> experimentIds) {
        if (experimentIds == null || experimentIds.size() < 2) {
            throw new ApiExceptions.BadRequestException("Provide at least 2 experimentIds to compare.");
        }
        if (experimentIds.size() > 10) {
            throw new ApiExceptions.BadRequestException("At most 10 experiments can be compared at once.");
        }

        List<BenchmarkDtos.BenchmarkResultsResponse> items = experimentIds.stream()
                .distinct()
                .map(this::getResults)
                .toList();

        List<String> warnings = new ArrayList<>();
        Set<String> envTargets = new HashSet<>();
        Set<String> javaVersions = new HashSet<>();
        Set<Object> repCounts = new HashSet<>();
        Set<String> projections = new HashSet<>();
        for (var item : items) {
            if (item.environmentMetadata() != null) {
                envTargets.add(String.valueOf(item.environmentMetadata().getOrDefault("environmentTarget", "unknown")));
                javaVersions.add(String.valueOf(item.environmentMetadata().getOrDefault("javaVersion", "unknown")));
            }
            if (item.configuration() != null && item.configuration().containsKey("measuredRepetitions")) {
                repCounts.add(item.configuration().get("measuredRepetitions"));
            }
            if (item.projectionMode() != null) {
                projections.add(item.projectionMode().name());
            }
            if (item.status() != ExperimentStatus.COMPLETED) {
                warnings.add("Experiment " + item.experimentId() + " is in status " + item.status() + " (incomplete).");
            }
        }
        if (envTargets.size() > 1) {
            warnings.add("Mixed execution environments detected (" + envTargets + "); do not treat local and cloud timings as directly comparable.");
        }
        if (javaVersions.size() > 1) {
            warnings.add("Different JVM versions detected across compared benchmarks (" + javaVersions + ").");
        }
        if (repCounts.size() > 1) {
            warnings.add("Measured repetition counts differ across compared benchmarks (" + repCounts + ").");
        }
        if (projections.size() > 1) {
            warnings.add("Compared datasets mix NATIVE_UNDIRECTED and UNDIRECTED_PROJECTION modes.");
        }
        return new BenchmarkDtos.BenchmarkComparisonResponse(items, warnings);
    }

    @Transactional(readOnly = true)
    public String exportCsv(UUID experimentId) {
        ExperimentEntity exp = requireExperiment(experimentId);
        List<BenchmarkRunEntity> runs = benchmarkRunRepository
                .findByExperimentIdOrderByAlgorithmAscRepetitionNumberAsc(experimentId);

        String envTarget = exp.getEnvironmentMetadata() != null
                ? String.valueOf(exp.getEnvironmentMetadata().getOrDefault("environmentTarget", "UNKNOWN"))
                : "UNKNOWN";

        StringBuilder sb = new StringBuilder();
        sb.append("experiment_id,dataset_id,environment_target,projection_mode,algorithm,repetition_number,is_warmup,")
                .append("vertex_count,edge_count,component_count,execution_time_ns,allocated_bytes,")
                .append("estimated_structure_bytes,memory_measurement_method,visited_vertices,examined_edges,")
                .append("queue_or_stack_ops,dsu_find_ops,dsu_union_ops,dsu_successful_unions,dsu_redundant_unions,")
                .append("correctness_passed,recorded_at\n");

        for (BenchmarkRunEntity r : runs) {
            sb.append(exp.getId()).append(',')
                    .append(exp.getDataset().getId()).append(',')
                    .append(csvSafe(envTarget)).append(',')
                    .append(exp.getProjectionMode().name()).append(',')
                    .append(r.getAlgorithm()).append(',')
                    .append(r.getRepetitionNumber()).append(',')
                    .append(r.isWarmup()).append(',')
                    .append(r.getVertexCount()).append(',')
                    .append(r.getEdgeCount()).append(',')
                    .append(r.getComponentCount()).append(',')
                    .append(r.getExecutionTimeNs()).append(',')
                    .append(r.getAllocatedBytes() != null ? r.getAllocatedBytes() : "").append(',')
                    .append(r.getEstimatedStructureBytes() != null ? r.getEstimatedStructureBytes() : "").append(',')
                    .append(csvSafe(r.getMemoryMeasurementMethod())).append(',')
                    .append(r.getVisitedVertices() != null ? r.getVisitedVertices() : "").append(',')
                    .append(r.getExaminedEdges() != null ? r.getExaminedEdges() : "").append(',')
                    .append(r.getQueueOrStackOps() != null ? r.getQueueOrStackOps() : "").append(',')
                    .append(r.getDsuFindOps() != null ? r.getDsuFindOps() : "").append(',')
                    .append(r.getDsuUnionOps() != null ? r.getDsuUnionOps() : "").append(',')
                    .append(r.getDsuSuccessfulUnions() != null ? r.getDsuSuccessfulUnions() : "").append(',')
                    .append(r.getDsuRedundantUnions() != null ? r.getDsuRedundantUnions() : "").append(',')
                    .append(r.isCorrectnessPassed()).append(',')
                    .append(r.getRecordedAt()).append('\n');
        }
        return sb.toString();
    }

    private BenchmarkDtos.BenchmarkStatusResponse toStatusResponse(ExperimentEntity exp) {
        int planned = 0;
        if (exp.getConfiguration() != null) {
            Object algosObj = exp.getConfiguration().get("algorithms");
            Object repsObj = exp.getConfiguration().get("measuredRepetitions");
            int algoCount = (algosObj instanceof Collection<?> c) ? c.size() : 0;
            int reps = (repsObj instanceof Number n) ? n.intValue() : 0;
            planned = algoCount * reps;
        }
        List<BenchmarkRunEntity> runs = benchmarkRunRepository
                .findByExperimentIdOrderByAlgorithmAscRepetitionNumberAsc(exp.getId());
        int completedMeasured = (int) runs.stream().filter(r -> !r.isWarmup()).count();

        return new BenchmarkDtos.BenchmarkStatusResponse(
                exp.getId(),
                exp.getDataset().getId(),
                exp.getDataset().getName(),
                exp.getStatus(),
                completedMeasured,
                planned,
                exp.getCorrectnessVerified(),
                exp.getErrorMessage(),
                exp.getCreatedAt(),
                exp.getStartedAt(),
                exp.getCompletedAt()
        );
    }

    private ExperimentEntity requireExperiment(UUID experimentId) {
        return experimentRepository.findById(experimentId)
                .orElseThrow(() -> new ApiExceptions.ResourceNotFoundException("Benchmark experiment not found: " + experimentId));
    }

    private Map<String, Object> buildSummaryMetricsMap(List<AlgorithmType> algos, List<RecordedRun> recordedRuns) {
        Map<String, Object> out = new LinkedHashMap<>();
        for (AlgorithmType algo : algos) {
            List<RecordedRun> measured = recordedRuns.stream()
                    .filter(r -> !r.warmup && r.algorithm == algo)
                    .toList();
            if (measured.isEmpty()) continue;
            long[] times = measured.stream().mapToLong(r -> r.outcome.result().metrics().executionTimeNs()).sorted().toArray();
            long[] allocs = measured.stream().map(r -> r.outcome.allocatedBytes()).filter(Objects::nonNull)
                    .mapToLong(Long::longValue).sorted().toArray();

            Map<String, Object> m = new LinkedHashMap<>();
            m.put("measuredRuns", times.length);
            m.put("medianTimeNs", percentile(times, 50));
            m.put("iqrTimeNs", percentile(times, 75) - percentile(times, 25));
            m.put("minTimeNs", times[0]);
            m.put("maxTimeNs", times[times.length - 1]);
            m.put("p95TimeNs", percentile(times, 95));
            if (allocs.length > 0) {
                m.put("medianAllocatedBytes", percentile(allocs, 50));
            }
            m.put("estimatedStructureBytes", measured.get(0).outcome.result().metrics().estimatedAuxiliaryBytes());
            m.put("memoryMeasurementMethod", measured.get(0).outcome.memoryMethod());
            out.put(algo.name(), m);
        }
        return out;
    }

    private List<BenchmarkDtos.AlgorithmStatSummaryDto> computeSummariesFromEntities(List<BenchmarkRunEntity> runs) {
        Map<String, List<BenchmarkRunEntity>> byAlgo = new LinkedHashMap<>();
        for (BenchmarkRunEntity r : runs) {
            if (!r.isWarmup()) {
                byAlgo.computeIfAbsent(r.getAlgorithm(), k -> new ArrayList<>()).add(r);
            }
        }
        List<BenchmarkDtos.AlgorithmStatSummaryDto> summaries = new ArrayList<>();
        for (Map.Entry<String, List<BenchmarkRunEntity>> e : byAlgo.entrySet()) {
            List<BenchmarkRunEntity> list = e.getValue();
            long[] times = list.stream().mapToLong(BenchmarkRunEntity::getExecutionTimeNs).sorted().toArray();
            long[] allocs = list.stream().map(BenchmarkRunEntity::getAllocatedBytes).filter(Objects::nonNull)
                    .mapToLong(Long::longValue).sorted().toArray();
            boolean allOk = list.stream().allMatch(BenchmarkRunEntity::isCorrectnessPassed);
            summaries.add(new BenchmarkDtos.AlgorithmStatSummaryDto(
                    e.getKey(),
                    times.length,
                    percentile(times, 50),
                    percentile(times, 75) - percentile(times, 25),
                    times[0],
                    times[times.length - 1],
                    percentile(times, 95),
                    allocs.length > 0 ? percentile(allocs, 50) : null,
                    list.get(0).getEstimatedStructureBytes(),
                    list.get(0).getMemoryMeasurementMethod(),
                    allOk
            ));
        }
        return summaries;
    }

    private static double percentile(long[] sorted, double p) {
        if (sorted.length == 0) return 0.0;
        if (sorted.length == 1) return sorted[0];
        double rank = (p / 100.0) * (sorted.length - 1);
        int lo = (int) Math.floor(rank);
        int hi = (int) Math.ceil(rank);
        if (lo == hi) return sorted[lo];
        return sorted[lo] + (rank - lo) * (sorted[hi] - sorted[lo]);
    }

    private static String csvSafe(String val) {
        if (val == null) return "";
        if (val.contains(",") || val.contains("\"") || val.contains("\n")) {
            return "\"" + val.replace("\"", "\"\"") + "\"";
        }
        return val;
    }

    private record RecordedRun(
            AlgorithmType algorithm,
            int repetitionNumber,
            boolean warmup,
            AlgorithmLabService.TimedOutcome outcome,
            boolean correct
    ) {
    }
}
