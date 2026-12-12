package com.fraudring.api.incremental.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

import java.util.List;
import java.util.UUID;

public final class IncrementalDtos {

    private IncrementalDtos() {
    }

    public record EdgeInput(
            @NotBlank String source,
            @NotBlank String target,
            String relationshipType
    ) {
    }

    public record SimulateIncrementalRequest(
            UUID datasetId,
            @Min(1) @Max(500) Integer maxEdges,
            List<String> vertices,
            @Valid List<EdgeInput> edgeSequence,
            boolean compareWithRebuilds,
            boolean persistExperiment
    ) {
    }

    public record StepOutcomeDto(
            int stepNumber,
            String source,
            String target,
            boolean mergedComponents,
            String dsuAction,
            int componentCountAfter,
            long dsuStepTimeNs,
            long dfsRebuildTimeNs,
            long bfsRebuildTimeNs,
            boolean partitionsEquivalent
    ) {
    }

    public record IncrementalSimulationResponse(
            UUID experimentId,
            int vertexCount,
            int totalInsertedEdges,
            int initialComponentCount,
            int finalComponentCount,
            long totalDsuTimeNs,
            long totalDfsRebuildTimeNs,
            long totalBfsRebuildTimeNs,
            long successfulUnions,
            long redundantUnions,
            long totalDsuUnionOps,
            boolean allStepsVerifiedEquivalent,
            List<StepOutcomeDto> steps,
            String deletionLimitationNote,
            String epistemicNotice
    ) {
    }
}
