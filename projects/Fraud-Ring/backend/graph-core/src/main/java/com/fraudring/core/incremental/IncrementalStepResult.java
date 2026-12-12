package com.fraudring.core.incremental;

/**
 * Per-step incremental connectivity comparison record.
 */
public record IncrementalStepResult(
        int stepNumber,
        int sourceIndex,
        int targetIndex,
        String sourceExternalId,
        String targetExternalId,
        boolean mergedComponents,
        int componentCountAfter,
        long dsuStepTimeNs,
        long dfsRebuildTimeNs,
        long bfsRebuildTimeNs,
        boolean partitionsEquivalent
) {
}
