package com.fraudring.api.algorithm.service;

import com.fraudring.api.algorithm.dto.AlgorithmDtos;
import com.fraudring.api.common.ApiExceptions;
import com.fraudring.api.common.PagedApiResponse;
import com.fraudring.api.dataset.model.DatasetEntity;
import com.fraudring.api.dataset.service.DatasetService;
import com.fraudring.api.experiment.model.BenchmarkRunEntity;
import com.fraudring.api.experiment.model.ComponentResultEntity;
import com.fraudring.api.experiment.model.ExperimentEntity;
import com.fraudring.api.experiment.model.ExperimentStatus;
import com.fraudring.api.experiment.model.ExperimentType;
import com.fraudring.api.experiment.repository.BenchmarkRunRepository;
import com.fraudring.api.experiment.repository.ComponentResultRepository;
import com.fraudring.api.experiment.repository.ExperimentRepository;
import com.fraudring.api.graph.dto.GraphExplorerDtos;
import com.fraudring.api.graph.service.GraphMaterializationService;
import com.fraudring.api.system.service.RuntimeEnvironmentService;
import com.fraudring.core.algorithm.*;
import com.fraudring.core.model.AdjacencyListGraph;
import com.fraudring.core.model.ComponentPartition;
import com.fraudring.core.validation.ComponentPartitionValidator;
import com.fraudring.core.validation.ValidationReport;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

/**
 * Algorithm Laboratory service delegating 100% of graph execution and mathematical
 * validation to pure {@code graph-core} implementations.
 */
@Service
public class AlgorithmLabService {

    private static final Logger log = LoggerFactory.getLogger(AlgorithmLabService.class);
    private static final int MAX_TRACE_VERTICES = 100;

    private final GraphMaterializationService materializationService;
    private final ExperimentRepository experimentRepository;
    private final BenchmarkRunRepository benchmarkRunRepository;
    private final ComponentResultRepository componentResultRepository;
    private final RuntimeEnvironmentService environmentService;
    private final JdbcTemplate jdbcTemplate;

    public AlgorithmLabService(
            GraphMaterializationService materializationService,
            ExperimentRepository experimentRepository,
            BenchmarkRunRepository benchmarkRunRepository,
            ComponentResultRepository componentResultRepository,
            RuntimeEnvironmentService environmentService,
            JdbcTemplate jdbcTemplate
    ) {
        this.materializationService = materializationService;
        this.experimentRepository = experimentRepository;
        this.benchmarkRunRepository = benchmarkRunRepository;
        this.componentResultRepository = componentResultRepository;
        this.environmentService = environmentService;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional
    public AlgorithmDtos.AlgorithmExecutionResponse executeSingle(AlgorithmDtos.ExecuteAlgorithmRequest req) {
        GraphMaterializationService.MaterializedGraph mat = loadOrThrow(req.datasetId());
        AdjacencyListGraph graph = mat.graph();
        DatasetEntity ds = mat.dataset();

        ConnectedComponentsAlgorithm algo = resolveAlgorithm(req.algorithm());
        if (req.algorithm() == AlgorithmType.BASELINE && graph.vertexCount() > RepeatedReachabilityBaseline.DEFAULT_MAX_SAFE_VERTICES) {
            throw new ApiExceptions.BadRequestException(
                    "Repeated-reachability BASELINE O(V(V+E)) is limited to V <= "
                            + RepeatedReachabilityBaseline.DEFAULT_MAX_SAFE_VERTICES + " (dataset has V=" + graph.vertexCount() + ").");
        }

        // Timed pure execution (zero tracing, zero DB queries)
        TimedOutcome outcome = runTimedWithAllocation(algo, graph);
        ValidationReport validation = ComponentPartitionValidator.validatePartition(graph, outcome.result.partition());

        // Separate untimed visual trace pass ONLY when requested for small graphs
        List<AlgorithmDtos.TraceStepDto> traceSteps = List.of();
        String traceNote = null;
        if (req.includeTrace()) {
            if (graph.vertexCount() > MAX_TRACE_VERTICES) {
                throw new ApiExceptions.BadRequestException(
                        "Visual step-by-step trace is limited to graphs with <= " + MAX_TRACE_VERTICES
                                + " vertices (dataset has " + graph.vertexCount() + ").");
            }
            AlgorithmResult traced = algo.executeWithTrace(graph, MAX_TRACE_VERTICES);
            traceSteps = traced.traceEvents().stream()
                    .map(ev -> new AlgorithmDtos.TraceStepDto(
                            ev.stepNumber(),
                            ev.action(),
                            ev.primaryVertex(),
                            ev.primaryVertex() >= 0 ? graph.externalId(ev.primaryVertex()) : null,
                            ev.secondaryVertex(),
                            ev.secondaryVertex() >= 0 ? graph.externalId(ev.secondaryVertex()) : null,
                            ev.componentCountOrId(),
                            ev.structureSnapshot()
                    ))
                    .toList();
            traceNote = "Visual trace executed in a separate untimed pass so instrumentation never contaminates execution timing.";
        }

        Instant now = Instant.now();
        UUID experimentId = null;
        if (req.persistResults()) {
            ExperimentEntity exp = persistExperimentAndPartition(
                    ds,
                    ExperimentType.ALGORITHM_RUN,
                    graph,
                    mat.dbLoadTimeNs(),
                    mat.graphBuildTimeNs(),
                    Map.of("algorithm", req.algorithm().name(), "includeTrace", req.includeTrace()),
                    List.of(outcome),
                    validation,
                    now
            );
            experimentId = exp.getId();
        }

        ComponentPartition part = outcome.result.partition();
        return new AlgorithmDtos.AlgorithmExecutionResponse(
                experimentId,
                ds.getId(),
                graph.projectionMode(),
                mat.dbLoadTimeNs(),
                mat.graphBuildTimeNs(),
                toMetricsDto(outcome),
                part.componentCount(),
                part.largestComponentSize(),
                part.isolatedVertexCount(),
                part.sizeDistribution(),
                toValidationDto(validation),
                traceSteps,
                traceNote,
                DatasetService.EPISTEMIC_NOTICE,
                now
        );
    }

    @Transactional
    public AlgorithmDtos.AlgorithmComparisonResponse compareAlgorithms(AlgorithmDtos.CompareAlgorithmsRequest req) {
        GraphMaterializationService.MaterializedGraph mat = loadOrThrow(req.datasetId());
        AdjacencyListGraph graph = mat.graph();
        DatasetEntity ds = mat.dataset();

        List<AlgorithmType> algos = new ArrayList<>(List.of(AlgorithmType.DFS, AlgorithmType.BFS, AlgorithmType.DSU));
        if (req.includeBaselineIfSmall() && graph.vertexCount() <= RepeatedReachabilityBaseline.DEFAULT_MAX_SAFE_VERTICES) {
            algos.add(AlgorithmType.BASELINE);
        }

        List<TimedOutcome> outcomes = new ArrayList<>(algos.size());
        Map<AlgorithmType, AlgorithmResult> byType = new EnumMap<>(AlgorithmType.class);
        for (AlgorithmType type : algos) {
            TimedOutcome out = runTimedWithAllocation(resolveAlgorithm(type), graph);
            outcomes.add(out);
            byType.put(type, out.result);
        }

        ValidationReport validation = ComponentPartitionValidator.validateAllEquivalent(graph, byType);
        Instant now = Instant.now();
        UUID experimentId = null;
        if (req.persistResults()) {
            ExperimentEntity exp = persistExperimentAndPartition(
                    ds,
                    ExperimentType.ALGORITHM_COMPARISON,
                    graph,
                    mat.dbLoadTimeNs(),
                    mat.graphBuildTimeNs(),
                    Map.of("algorithms", algos.stream().map(Enum::name).toList()),
                    outcomes,
                    validation,
                    now
            );
            experimentId = exp.getId();
        }

        ComponentPartition part = outcomes.get(0).result.partition();
        log.info("Algorithm comparison on dataset {} (V={}, E={}, algos={}, valid={}, components={})",
                ds.getId(), graph.vertexCount(), graph.undirectedEdgeCount(), algos, validation.valid(), part.componentCount());

        return new AlgorithmDtos.AlgorithmComparisonResponse(
                experimentId,
                ds.getId(),
                graph.projectionMode(),
                mat.dbLoadTimeNs(),
                mat.graphBuildTimeNs(),
                graph.vertexCount(),
                graph.undirectedEdgeCount(),
                part.componentCount(),
                part.largestComponentSize(),
                part.isolatedVertexCount(),
                part.sizeDistribution(),
                outcomes.stream().map(this::toMetricsDto).toList(),
                toValidationDto(validation),
                DatasetService.EPISTEMIC_NOTICE,
                now
        );
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getExperiment(UUID experimentId) {
        ExperimentEntity exp = experimentRepository.findById(experimentId)
                .orElseThrow(() -> new ApiExceptions.ResourceNotFoundException("Experiment not found: " + experimentId));
        List<BenchmarkRunEntity> runs = benchmarkRunRepository
                .findByExperimentIdOrderByAlgorithmAscRepetitionNumberAsc(experimentId);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("id", exp.getId());
        out.put("datasetId", exp.getDataset().getId());
        out.put("datasetSchemaVersion", exp.getDatasetSchemaVersion());
        out.put("experimentType", exp.getExperimentType());
        out.put("status", exp.getStatus());
        out.put("projectionMode", exp.getProjectionMode());
        out.put("configuration", exp.getConfiguration());
        out.put("environmentMetadata", exp.getEnvironmentMetadata());
        out.put("dbLoadTimeNs", exp.getDbLoadTimeNs());
        out.put("graphBuildTimeNs", exp.getGraphBuildTimeNs());
        out.put("correctnessVerified", exp.getCorrectnessVerified());
        out.put("correctnessReport", exp.getCorrectnessReport());
        out.put("componentCount", exp.getComponentCount());
        out.put("largestComponentSize", exp.getLargestComponentSize());
        out.put("isolatedComponentCount", exp.getIsolatedComponentCount());
        out.put("summaryMetrics", exp.getSummaryMetrics());
        out.put("runsCount", runs.size());
        out.put("startedAt", exp.getStartedAt());
        out.put("completedAt", exp.getCompletedAt());
        out.put("createdAt", exp.getCreatedAt());
        return out;
    }

    @Transactional(readOnly = true)
    public PagedApiResponse<GraphExplorerDtos.ComponentSummaryDto> getExperimentComponents(
            UUID experimentId,
            int page,
            int size,
            String requestId
    ) {
        if (!experimentRepository.existsById(experimentId)) {
            throw new ApiExceptions.ResourceNotFoundException("Experiment not found: " + experimentId);
        }
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 200));
        Page<ComponentResultEntity> compPage = componentResultRepository
                .findByExperimentIdAndSizeGreaterThanEqualOrderByComponentRankAsc(
                        experimentId, 1, PageRequest.of(safePage, safeSize));
        List<GraphExplorerDtos.ComponentSummaryDto> items = compPage.getContent().stream()
                .map(c -> new GraphExplorerDtos.ComponentSummaryDto(
                        c.getId(), experimentId, c.getComponentRank(), c.getSize(),
                        c.getInternalEdgeCount(), c.getDensity(),
                        c.getRepresentativeNode().getExternalId(), c.getSampleMemberIds()))
                .toList();
        return PagedApiResponse.of(items, safePage, safeSize, compPage.getTotalElements(), requestId);
    }

    @Transactional(readOnly = true)
    public AlgorithmDtos.ValidationSummaryDto revalidateExperiment(UUID experimentId) {
        ExperimentEntity exp = experimentRepository.findById(experimentId)
                .orElseThrow(() -> new ApiExceptions.ResourceNotFoundException("Experiment not found: " + experimentId));
        GraphMaterializationService.MaterializedGraph mat = loadOrThrow(exp.getDataset().getId());
        AdjacencyListGraph graph = mat.graph();

        Map<AlgorithmType, AlgorithmResult> results = new EnumMap<>(AlgorithmType.class);
        results.put(AlgorithmType.DFS, new IterativeDfs().execute(graph));
        results.put(AlgorithmType.BFS, new IterativeBfs().execute(graph));
        results.put(AlgorithmType.DSU, new DisjointSetUnion().execute(graph));
        if (graph.vertexCount() <= RepeatedReachabilityBaseline.DEFAULT_MAX_SAFE_VERTICES) {
            results.put(AlgorithmType.BASELINE, new RepeatedReachabilityBaseline().execute(graph));
        }
        return toValidationDto(ComponentPartitionValidator.validateAllEquivalent(graph, results));
    }

    /**
     * Persists canonical {@link ComponentResultEntity} and {@code component_members} rows
     * via high-speed JDBC batching for any verified experiment.
     */
    public void persistComponentPartition(ExperimentEntity experiment, AdjacencyListGraph graph, ComponentPartition partition) {
        int vCount = graph.vertexCount();
        if (vCount == 0 || partition.componentCount() == 0) {
            return;
        }
        UUID datasetId = experiment.getDataset().getId();
        long[] nodeDbIds = new long[vCount];
        jdbcTemplate.query(
                "SELECT node_index, id FROM graph_nodes WHERE dataset_id = ? ORDER BY node_index ASC",
                rs -> {
                    nodeDbIds[rs.getInt(1)] = rs.getLong(2);
                },
                datasetId
        );

        // Compute internal unique undirected edge counts per canonical component
        int[] internalEdges = new int[partition.componentCount()];
        for (int u = 0; u < vCount; u++) {
            int cu = partition.componentIdOf(u);
            for (int w : graph.undirectedNeighbors(u)) {
                if (u < w && partition.componentIdOf(w) == cu) {
                    internalEdges[cu]++;
                }
            }
        }

        List<int[]> components = partition.components();
        List<Object[]> compRows = new ArrayList<>(components.size());
        for (int i = 0; i < components.size(); i++) {
            int[] members = components.get(i);
            int rank = i + 1;
            int sz = members.length;
            int eCount = internalEdges[i];
            double density = sz > 1 ? (2.0 * eCount) / ((double) sz * (sz - 1.0)) : 0.0;
            long repNodeId = nodeDbIds[members[0]];

            StringBuilder sampleJson = new StringBuilder("[");
            int sampleLim = Math.min(25, sz);
            for (int k = 0; k < sampleLim; k++) {
                if (k > 0) sampleJson.append(',');
                sampleJson.append('"').append(escapeJson(graph.externalId(members[k]))).append('"');
            }
            sampleJson.append(']');

            compRows.add(new Object[]{
                    experiment.getId(), datasetId, rank, sz, eCount, density, repNodeId, sampleJson.toString()
            });
        }

        jdbcTemplate.batchUpdate(
                """
                INSERT INTO component_results (
                    experiment_id, dataset_id, component_rank, size, internal_edge_count,
                    density, representative_node_id, sample_member_ids
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?::jsonb)
                """,
                compRows
        );

        // Fetch generated component_results.id keyed by component_rank
        long[] compDbIdByIdx = new long[components.size()];
        jdbcTemplate.query(
                "SELECT component_rank, id FROM component_results WHERE experiment_id = ? ORDER BY component_rank ASC",
                rs -> {
                    compDbIdByIdx[rs.getInt(1) - 1] = rs.getLong(2);
                },
                experiment.getId()
        );

        List<Object[]> memberBatch = new ArrayList<>(Math.min(5000, vCount));
        for (int i = 0; i < components.size(); i++) {
            long compId = compDbIdByIdx[i];
            for (int vIdx : components.get(i)) {
                memberBatch.add(new Object[]{compId, nodeDbIds[vIdx]});
                if (memberBatch.size() >= 5000) {
                    jdbcTemplate.batchUpdate("INSERT INTO component_members (component_id, node_id) VALUES (?, ?)", memberBatch);
                    memberBatch.clear();
                }
            }
        }
        if (!memberBatch.isEmpty()) {
            jdbcTemplate.batchUpdate("INSERT INTO component_members (component_id, node_id) VALUES (?, ?)", memberBatch);
        }
    }

    private ExperimentEntity persistExperimentAndPartition(
            DatasetEntity ds,
            ExperimentType type,
            AdjacencyListGraph graph,
            long dbLoadNs,
            long graphBuildNs,
            Map<String, Object> config,
            List<TimedOutcome> outcomes,
            ValidationReport validation,
            Instant completedAt
    ) {
        ComponentPartition primaryPart = outcomes.get(0).result.partition();
        ExperimentEntity exp = new ExperimentEntity();
        exp.setDataset(ds);
        exp.setDatasetSchemaVersion(ds.getSchemaVersion());
        exp.setExperimentType(type);
        exp.setStatus(ExperimentStatus.COMPLETED);
        exp.setProjectionMode(graph.projectionMode());
        exp.setConfiguration(config);
        exp.setEnvironmentMetadata(environmentService.captureEnvironmentMetadata());
        exp.setDbLoadTimeNs(dbLoadNs);
        exp.setGraphBuildTimeNs(graphBuildNs);
        exp.setCorrectnessVerified(validation.valid());
        exp.setCorrectnessReport(Map.of(
                "valid", validation.valid(),
                "everyVertexInExactlyOneComponent", validation.everyVertexInExactlyOneComponent(),
                "allEdgeEndpointsShareComponent", validation.allEdgeEndpointsShareComponent(),
                "everyComponentInternallyReachable", validation.everyComponentInternallyReachable(),
                "isolatedVerticesAreSingletons", validation.isolatedVerticesAreSingletons(),
                "allAlgorithmsEquivalent", validation.allAlgorithmsEquivalent(),
                "violations", validation.violations()
        ));
        exp.setComponentCount(primaryPart.componentCount());
        exp.setLargestComponentSize(primaryPart.largestComponentSize());
        exp.setIsolatedComponentCount(primaryPart.isolatedVertexCount());

        Map<String, Object> summary = new LinkedHashMap<>();
        for (TimedOutcome out : outcomes) {
            summary.put(out.result.metrics().algorithm().name(), Map.of(
                    "executionTimeNs", out.result.metrics().executionTimeNs(),
                    "allocatedBytes", out.allocatedBytes != null ? out.allocatedBytes : -1L,
                    "estimatedAuxiliaryBytes", out.result.metrics().estimatedAuxiliaryBytes()
            ));
        }
        exp.setSummaryMetrics(summary);
        exp.setStartedAt(completedAt);
        exp.setCompletedAt(completedAt);
        exp = experimentRepository.saveAndFlush(exp);

        for (TimedOutcome out : outcomes) {
            ExecutionMetrics m = out.result.metrics();
            BenchmarkRunEntity run = new BenchmarkRunEntity();
            run.setExperiment(exp);
            run.setAlgorithm(m.algorithm().name());
            run.setRepetitionNumber(1);
            run.setWarmup(false);
            run.setVertexCount(m.vertexCount());
            run.setEdgeCount(m.undirectedEdgeCount());
            run.setComponentCount(m.componentCount());
            run.setExecutionTimeNs(m.executionTimeNs());
            run.setAllocatedBytes(out.allocatedBytes);
            run.setEstimatedStructureBytes(m.estimatedAuxiliaryBytes());
            run.setMemoryMeasurementMethod(out.memoryMethod);
            run.setVisitedVertices(m.visitedVertices());
            run.setExaminedEdges(m.examinedEdges());
            run.setQueueOrStackOps(m.queueOrStackOps());
            run.setDsuFindOps(m.dsuFindOps());
            run.setDsuUnionOps(m.dsuUnionOps());
            run.setDsuSuccessfulUnions(m.dsuSuccessfulUnions());
            run.setDsuRedundantUnions(m.dsuRedundantUnions());
            run.setCorrectnessPassed(validation.valid());
            benchmarkRunRepository.save(run);
        }

        persistComponentPartition(exp, graph, primaryPart);
        return exp;
    }

    public TimedOutcome runTimedWithAllocation(ConnectedComponentsAlgorithm algo, AdjacencyListGraph graph) {
        long allocBefore = environmentService.currentThreadAllocatedBytes();
        AlgorithmResult res = algo.execute(graph);
        long allocAfter = environmentService.currentThreadAllocatedBytes();
        Long allocated = (allocBefore >= 0 && allocAfter >= allocBefore) ? (allocAfter - allocBefore) : null;
        String method = allocated != null ? "THREAD_MXBEAN_ALLOCATED_BYTES" : "THEORETICAL_STRUCTURAL_ESTIMATE";
        return new TimedOutcome(res, allocated, method);
    }

    public static ConnectedComponentsAlgorithm resolveAlgorithm(AlgorithmType type) {
        return switch (type) {
            case DFS -> new IterativeDfs();
            case BFS -> new IterativeBfs();
            case DSU -> new DisjointSetUnion();
            case BASELINE -> new RepeatedReachabilityBaseline();
        };
    }

    private GraphMaterializationService.MaterializedGraph loadOrThrow(UUID datasetId) {
        try {
            return materializationService.loadGraph(datasetId);
        } catch (IllegalArgumentException ex) {
            throw new ApiExceptions.ResourceNotFoundException(ex.getMessage());
        }
    }

    private AlgorithmDtos.AlgorithmMetricsDto toMetricsDto(TimedOutcome out) {
        ExecutionMetrics m = out.result.metrics();
        return new AlgorithmDtos.AlgorithmMetricsDto(
                m.algorithm(),
                m.executionTimeNs(),
                m.executionTimeNs() / 1_000_000.0,
                m.vertexCount(),
                m.undirectedEdgeCount(),
                m.componentCount(),
                m.visitedVertices(),
                m.examinedEdges(),
                m.queueOrStackOps(),
                m.dsuFindOps(),
                m.dsuUnionOps(),
                m.dsuSuccessfulUnions(),
                m.dsuRedundantUnions(),
                out.allocatedBytes,
                m.estimatedAuxiliaryBytes(),
                out.memoryMethod
        );
    }

    private static AlgorithmDtos.ValidationSummaryDto toValidationDto(ValidationReport r) {
        return new AlgorithmDtos.ValidationSummaryDto(
                r.valid(),
                r.everyVertexInExactlyOneComponent(),
                r.allEdgeEndpointsShareComponent(),
                r.everyComponentInternallyReachable(),
                r.isolatedVerticesAreSingletons(),
                r.allAlgorithmsEquivalent(),
                r.violations()
        );
    }

    private static String escapeJson(String s) {
        return s.replace("\\", "\\\\").replace("\"", "\\\"");
    }

    public record TimedOutcome(AlgorithmResult result, Long allocatedBytes, String memoryMethod) {
    }
}
