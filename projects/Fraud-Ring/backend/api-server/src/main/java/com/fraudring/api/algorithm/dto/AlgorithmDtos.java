package com.fraudring.api.algorithm.dto;

import com.fraudring.core.algorithm.AlgorithmType;
import com.fraudring.core.model.ProjectionMode;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class AlgorithmDtos {

    private AlgorithmDtos() {
    }

    public record ExecuteAlgorithmRequest(
            @NotNull UUID datasetId,
            @NotNull AlgorithmType algorithm,
            boolean includeTrace,
            boolean persistResults
    ) {
    }

    public record CompareAlgorithmsRequest(
            @NotNull UUID datasetId,
            boolean includeBaselineIfSmall,
            boolean persistResults
    ) {
    }

    public record AlgorithmMetricsDto(
            AlgorithmType algorithm,
            long executionTimeNs,
            double executionTimeMs,
            int vertexCount,
            int undirectedEdgeCount,
            int componentCount,
            long visitedVertices,
            long examinedEdges,
            long queueOrStackOps,
            long dsuFindOps,
            long dsuUnionOps,
            long dsuSuccessfulUnions,
            long dsuRedundantUnions,
            Long threadAllocatedBytes,
            long estimatedAuxiliaryBytes,
            String memoryMeasurementMethod
    ) {
    }

    public record ValidationSummaryDto(
            boolean valid,
            boolean everyVertexInExactlyOneComponent,
            boolean allEdgeEndpointsShareComponent,
            boolean everyComponentInternallyReachable,
            boolean isolatedVerticesAreSingletons,
            boolean allAlgorithmsEquivalent,
            List<String> violations
    ) {
    }

    public record TraceStepDto(
            int stepNumber,
            String action,
            int primaryVertex,
            String primaryExternalId,
            int secondaryVertex,
            String secondaryExternalId,
            int componentCountOrId,
            List<Integer> structureSnapshot
    ) {
    }

    public record AlgorithmExecutionResponse(
            UUID experimentId,
            UUID datasetId,
            ProjectionMode projectionMode,
            long dbLoadTimeNs,
            long graphBuildTimeNs,
            AlgorithmMetricsDto metrics,
            int componentCount,
            int largestComponentSize,
            int isolatedVertexCount,
            Map<Integer, Integer> componentSizeDistribution,
            ValidationSummaryDto validation,
            List<TraceStepDto> traceEvents,
            String traceTimingNote,
            String epistemicNotice,
            Instant completedAt
    ) {
    }

    public record AlgorithmComparisonResponse(
            UUID experimentId,
            UUID datasetId,
            ProjectionMode projectionMode,
            long dbLoadTimeNs,
            long graphBuildTimeNs,
            int vertexCount,
            int undirectedEdgeCount,
            int componentCount,
            int largestComponentSize,
            int isolatedVertexCount,
            Map<Integer, Integer> componentSizeDistribution,
            List<AlgorithmMetricsDto> results,
            ValidationSummaryDto validation,
            String epistemicNotice,
            Instant completedAt
    ) {
    }
}
