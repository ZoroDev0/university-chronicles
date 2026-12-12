package com.fraudring.api.benchmark.dto;

import com.fraudring.api.experiment.model.ExperimentStatus;
import com.fraudring.core.algorithm.AlgorithmType;
import com.fraudring.core.model.ProjectionMode;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class BenchmarkDtos {

    private BenchmarkDtos() {
    }

    public record StartBenchmarkRequest(
            @NotNull UUID datasetId,
            @NotEmpty List<AlgorithmType> algorithms,
            @Min(0) @Max(10) int warmupIterations,
            @Min(1) @Max(50) int measuredRepetitions,
            boolean validateEveryRun
    ) {
    }

    public record BenchmarkAcceptedResponse(
            UUID experimentId,
            UUID datasetId,
            ExperimentStatus status,
            String statusUrl,
            String resultsUrl,
            String csvExportUrl,
            Instant queuedAt
    ) {
    }

    public record BenchmarkStatusResponse(
            UUID experimentId,
            UUID datasetId,
            String datasetName,
            ExperimentStatus status,
            int completedMeasuredRuns,
            int totalPlannedMeasuredRuns,
            Boolean correctnessVerified,
            String errorMessage,
            Instant createdAt,
            Instant startedAt,
            Instant completedAt
    ) {
    }

    public record RawRunDto(
            Long id,
            String algorithm,
            int repetitionNumber,
            boolean warmup,
            int vertexCount,
            int edgeCount,
            int componentCount,
            long executionTimeNs,
            Long allocatedBytes,
            Long estimatedStructureBytes,
            String memoryMeasurementMethod,
            Long visitedVertices,
            Long examinedEdges,
            Long queueOrStackOps,
            Long dsuFindOps,
            Long dsuUnionOps,
            Long dsuSuccessfulUnions,
            Long dsuRedundantUnions,
            boolean correctnessPassed,
            Instant recordedAt
    ) {
    }

    public record AlgorithmStatSummaryDto(
            String algorithm,
            int measuredCount,
            double medianTimeNs,
            double iqrTimeNs,
            long minTimeNs,
            long maxTimeNs,
            double p95TimeNs,
            Double medianAllocatedBytes,
            Long estimatedStructureBytes,
            String memoryMeasurementMethod,
            boolean allCorrect
    ) {
    }

    public record BenchmarkResultsResponse(
            UUID experimentId,
            UUID datasetId,
            String datasetName,
            ExperimentStatus status,
            ProjectionMode projectionMode,
            Long dbLoadTimeNs,
            Long graphBuildTimeNs,
            Integer componentCount,
            Integer largestComponentSize,
            Integer isolatedComponentCount,
            Boolean correctnessVerified,
            Map<String, Object> configuration,
            Map<String, Object> environmentMetadata,
            List<AlgorithmStatSummaryDto> summaries,
            List<RawRunDto> rawRuns,
            String epistemicNotice,
            Instant startedAt,
            Instant completedAt
    ) {
    }

    public record BenchmarkComparisonResponse(
            List<BenchmarkResultsResponse> experiments,
            List<String> comparabilityWarnings
    ) {
    }
}
