package com.fraudring.api.incremental.service;

import com.fraudring.api.common.ApiExceptions;
import com.fraudring.api.dataset.model.DatasetEntity;
import com.fraudring.api.dataset.service.DatasetService;
import com.fraudring.api.experiment.model.BenchmarkRunEntity;
import com.fraudring.api.experiment.model.ExperimentEntity;
import com.fraudring.api.experiment.model.ExperimentStatus;
import com.fraudring.api.experiment.model.ExperimentType;
import com.fraudring.api.experiment.repository.BenchmarkRunRepository;
import com.fraudring.api.experiment.repository.ExperimentRepository;
import com.fraudring.api.graph.service.GraphMaterializationService;
import com.fraudring.api.incremental.dto.IncrementalDtos;
import com.fraudring.api.system.service.RuntimeEnvironmentService;
import com.fraudring.core.incremental.IncrementalConnectivityRunner;
import com.fraudring.core.model.AdjacencyListGraph;
import com.fraudring.core.model.ProjectionMode;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

@Service
public class IncrementalService {

    private static final String DELETION_NOTE =
            "Disjoint Set Union excels at online incremental edge insertions in amortized O(alpha(V)) time per edge, "
                    + "but does not directly support arbitrary edge deletions. Deletion workflows require rebuilding the graph "
                    + "from remaining edges or using specialized offline/dynamic-connectivity data structures.";

    private final GraphMaterializationService materializationService;
    private final ExperimentRepository experimentRepository;
    private final BenchmarkRunRepository benchmarkRunRepository;
    private final RuntimeEnvironmentService environmentService;

    public IncrementalService(
            GraphMaterializationService materializationService,
            ExperimentRepository experimentRepository,
            BenchmarkRunRepository benchmarkRunRepository,
            RuntimeEnvironmentService environmentService
    ) {
        this.materializationService = materializationService;
        this.experimentRepository = experimentRepository;
        this.benchmarkRunRepository = benchmarkRunRepository;
        this.environmentService = environmentService;
    }

    @Transactional
    public IncrementalDtos.IncrementalSimulationResponse simulate(IncrementalDtos.SimulateIncrementalRequest req) {
        List<String> vertexIds;
        List<int[]> orderedPairs;
        DatasetEntity sourceDataset = null;
        ProjectionMode projectionMode = ProjectionMode.NATIVE_UNDIRECTED;

        if (req.datasetId() != null) {
            GraphMaterializationService.MaterializedGraph mat;
            try {
                mat = materializationService.loadGraph(req.datasetId());
            } catch (IllegalArgumentException ex) {
                throw new ApiExceptions.ResourceNotFoundException(ex.getMessage());
            }
            sourceDataset = mat.dataset();
            AdjacencyListGraph graph = mat.graph();
            projectionMode = graph.projectionMode();

            int limitEdges = req.maxEdges() != null ? req.maxEdges() : 200;
            if (req.compareWithRebuilds() && graph.vertexCount() > 5_000) {
                throw new ApiExceptions.BadRequestException(
                        "Per-edge full DFS/BFS rebuild comparison is capped at V <= 5,000 for interactive requests (dataset has V="
                                + graph.vertexCount() + "). Set compareWithRebuilds=false for larger datasets.");
            }
            vertexIds = new ArrayList<>(graph.vertexCount());
            for (int i = 0; i < graph.vertexCount(); i++) {
                vertexIds.add(graph.externalId(i));
            }
            int edgeCount = Math.min(limitEdges, graph.validEdgeRecordCount());
            orderedPairs = new ArrayList<>(edgeCount);
            for (int i = 0; i < edgeCount; i++) {
                orderedPairs.add(new int[]{graph.edgeSource(i), graph.edgeTarget(i)});
            }
        } else {
            if ((req.vertices() == null || req.vertices().isEmpty())
                    && (req.edgeSequence() == null || req.edgeSequence().isEmpty())) {
                throw new ApiExceptions.BadRequestException(
                        "Provide either datasetId or inline vertices/edgeSequence for incremental simulation.");
            }
            Map<String, Integer> idToIdx = new LinkedHashMap<>();
            vertexIds = new ArrayList<>();
            if (req.vertices() != null) {
                for (String v : req.vertices()) {
                    if (v != null && !v.isBlank()) {
                        String trimmed = v.trim();
                        if (!idToIdx.containsKey(trimmed)) {
                            idToIdx.put(trimmed, vertexIds.size());
                            vertexIds.add(trimmed);
                        }
                    }
                }
            }
            orderedPairs = new ArrayList<>();
            if (req.edgeSequence() != null) {
                if (req.edgeSequence().size() > 500) {
                    throw new ApiExceptions.BadRequestException("Inline edgeSequence cannot exceed 500 edges.");
                }
                for (IncrementalDtos.EdgeInput e : req.edgeSequence()) {
                    String s = e.source().trim();
                    String t = e.target().trim();
                    int u = idToIdx.computeIfAbsent(s, k -> {
                        int idx = vertexIds.size();
                        vertexIds.add(k);
                        return idx;
                    });
                    int v = idToIdx.computeIfAbsent(t, k -> {
                        int idx = vertexIds.size();
                        vertexIds.add(k);
                        return idx;
                    });
                    orderedPairs.add(new int[]{u, v});
                }
            }
        }

        IncrementalConnectivityRunner runner = new IncrementalConnectivityRunner();
        IncrementalConnectivityRunner.IncrementalSummary summary =
                runner.runSequence(vertexIds, orderedPairs, req.compareWithRebuilds());

        UUID experimentId = null;
        if (req.persistExperiment() && sourceDataset != null) {
            ExperimentEntity exp = new ExperimentEntity();
            exp.setDataset(sourceDataset);
            exp.setDatasetSchemaVersion(sourceDataset.getSchemaVersion());
            exp.setExperimentType(ExperimentType.INCREMENTAL_STUDY);
            exp.setStatus(ExperimentStatus.COMPLETED);
            exp.setProjectionMode(projectionMode);
            exp.setConfiguration(Map.of(
                    "insertedEdges", summary.totalInsertedEdges(),
                    "compareWithRebuilds", req.compareWithRebuilds()
            ));
            exp.setEnvironmentMetadata(environmentService.captureEnvironmentMetadata());
            exp.setCorrectnessVerified(summary.allStepsVerifiedEquivalent());
            exp.setComponentCount(summary.finalComponentCount());
            exp.setSummaryMetrics(Map.of(
                    "totalDsuTimeNs", summary.totalDsuTimeNs(),
                    "totalDfsRebuildTimeNs", summary.totalDfsRebuildTimeNs(),
                    "totalBfsRebuildTimeNs", summary.totalBfsRebuildTimeNs(),
                    "successfulUnions", summary.successfulUnions(),
                    "redundantUnions", summary.redundantUnions()
            ));
            Instant now = Instant.now();
            exp.setStartedAt(now);
            exp.setCompletedAt(now);
            exp = experimentRepository.saveAndFlush(exp);
            experimentId = exp.getId();

            saveIncrementalRun(exp, "INCREMENTAL_DSU", summary.vertexCount(), summary.totalInsertedEdges(),
                    summary.finalComponentCount(), summary.totalDsuTimeNs(), summary);
            if (req.compareWithRebuilds()) {
                saveIncrementalRun(exp, "INCREMENTAL_DFS_REBUILD", summary.vertexCount(), summary.totalInsertedEdges(),
                        summary.finalComponentCount(), summary.totalDfsRebuildTimeNs(), summary);
                saveIncrementalRun(exp, "INCREMENTAL_BFS_REBUILD", summary.vertexCount(), summary.totalInsertedEdges(),
                        summary.finalComponentCount(), summary.totalBfsRebuildTimeNs(), summary);
            }
        }

        List<IncrementalDtos.StepOutcomeDto> steps = summary.steps().stream()
                .map(s -> new IncrementalDtos.StepOutcomeDto(
                        s.stepNumber(),
                        s.sourceExternalId(),
                        s.targetExternalId(),
                        s.mergedComponents(),
                        s.mergedComponents() ? "MERGED_COMPONENTS" : "REDUNDANT_ALREADY_CONNECTED",
                        s.componentCountAfter(),
                        s.dsuStepTimeNs(),
                        s.dfsRebuildTimeNs(),
                        s.bfsRebuildTimeNs(),
                        s.partitionsEquivalent()
                ))
                .toList();

        return new IncrementalDtos.IncrementalSimulationResponse(
                experimentId,
                summary.vertexCount(),
                summary.totalInsertedEdges(),
                summary.initialComponentCount(),
                summary.finalComponentCount(),
                summary.totalDsuTimeNs(),
                summary.totalDfsRebuildTimeNs(),
                summary.totalBfsRebuildTimeNs(),
                summary.successfulUnions(),
                summary.redundantUnions(),
                summary.successfulUnions() + summary.redundantUnions(),
                summary.allStepsVerifiedEquivalent(),
                steps,
                DELETION_NOTE,
                DatasetService.EPISTEMIC_NOTICE
        );
    }

    private void saveIncrementalRun(
            ExperimentEntity exp,
            String algoName,
            int v,
            int e,
            int finalComponents,
            long totalTimeNs,
            IncrementalConnectivityRunner.IncrementalSummary summary
    ) {
        BenchmarkRunEntity run = new BenchmarkRunEntity();
        run.setExperiment(exp);
        run.setAlgorithm(algoName);
        run.setRepetitionNumber(1);
        run.setWarmup(false);
        run.setVertexCount(v);
        run.setEdgeCount(e);
        run.setComponentCount(finalComponents);
        run.setExecutionTimeNs(totalTimeNs);
        run.setMemoryMeasurementMethod("INCREMENTAL_WALL_CLOCK_NS");
        if ("INCREMENTAL_DSU".equals(algoName)) {
            run.setDsuUnionOps(summary.successfulUnions() + summary.redundantUnions());
            run.setDsuSuccessfulUnions(summary.successfulUnions());
            run.setDsuRedundantUnions(summary.redundantUnions());
        }
        run.setCorrectnessPassed(summary.allStepsVerifiedEquivalent());
        benchmarkRunRepository.save(run);
    }
}
