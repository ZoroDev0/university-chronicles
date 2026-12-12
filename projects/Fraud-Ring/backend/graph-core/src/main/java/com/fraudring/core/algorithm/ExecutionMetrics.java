package com.fraudring.core.algorithm;

/**
 * Pure algorithm execution metrics recorded strictly inside the algorithm boundary,
 * isolated from database loading, graph construction, and UI tracing.
 */
public record ExecutionMetrics(
        AlgorithmType algorithm,
        long executionTimeNs,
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
        long estimatedAuxiliaryBytes
) {
}
