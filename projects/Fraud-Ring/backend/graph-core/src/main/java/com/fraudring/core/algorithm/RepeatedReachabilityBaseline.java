package com.fraudring.core.algorithm;

import com.fraudring.core.model.AdjacencyListGraph;
import com.fraudring.core.model.ComponentPartition;

import java.util.Arrays;
import java.util.List;
import java.util.Objects;

/**
 * Repeated-Reachability Baseline Algorithm — independent O(V(V + E)) correctness oracle
 * intended strictly for smaller graphs (guardrail default: V <= 5,000).
 *
 * <p>Algorithmic design:
 * For EVERY vertex {@code v in 0..V-1}, independently computes the full reachability set
 * R(v) from scratch using a standalone frontier scan, and assigns {@code componentId[v] = min(R(v))}.
 * Because every vertex computes its own independent minimum reachable representative without
 * sharing global visited state across outer iterations, it provides an independent mathematical
 * oracle to cross-validate {@link IterativeDfs}, {@link IterativeBfs}, and {@link DisjointSetUnion}.
 *
 * <p>Expected complexity: O(V * (V + E)) time, O(V) auxiliary space.
 */
public final class RepeatedReachabilityBaseline implements ConnectedComponentsAlgorithm {

    public static final int DEFAULT_MAX_SAFE_VERTICES = 5_000;

    private final int maxAllowedVertices;

    public RepeatedReachabilityBaseline() {
        this(DEFAULT_MAX_SAFE_VERTICES);
    }

    public RepeatedReachabilityBaseline(int maxAllowedVertices) {
        if (maxAllowedVertices < 1) {
            throw new IllegalArgumentException("maxAllowedVertices must be >= 1");
        }
        this.maxAllowedVertices = maxAllowedVertices;
    }

    public int maxAllowedVertices() {
        return maxAllowedVertices;
    }

    @Override
    public AlgorithmType type() {
        return AlgorithmType.BASELINE;
    }

    @Override
    public AlgorithmResult execute(AdjacencyListGraph graph) {
        Objects.requireNonNull(graph, "graph");
        int n = graph.vertexCount();
        if (n > maxAllowedVertices) {
            throw new IllegalArgumentException(
                    "RepeatedReachabilityBaseline O(V(V+E)) is restricted to V <= " + maxAllowedVertices
                            + " (received V=" + n + ") to prevent impractical quadratic runtimes.");
        }

        long startNs = System.nanoTime();

        int[] componentRepresentative = new int[n];
        boolean[] seen = new boolean[n];
        int[] frontier = new int[n];
        long visitedCount = 0;
        long examinedEdges = 0;

        for (int source = 0; source < n; source++) {
            Arrays.fill(seen, false);
            int head = 0;
            int tail = 0;
            seen[source] = true;
            frontier[tail++] = source;
            int minReachable = source;

            while (head < tail) {
                int u = frontier[head++];
                visitedCount++;
                if (u < minReachable) {
                    minReachable = u;
                }
                int[] neighbors = graph.undirectedNeighbors(u);
                for (int w : neighbors) {
                    examinedEdges++;
                    if (!seen[w]) {
                        seen[w] = true;
                        frontier[tail++] = w;
                    }
                }
            }
            componentRepresentative[source] = minReachable;
        }

        long elapsedNs = System.nanoTime() - startNs;

        ComponentPartition partition = ComponentPartition.fromRawLabels(componentRepresentative);
        long auxBytes = 48L + (long) n * 9L;
        ExecutionMetrics metrics = new ExecutionMetrics(
                AlgorithmType.BASELINE,
                elapsedNs,
                n,
                graph.undirectedEdgeCount(),
                partition.componentCount(),
                visitedCount,
                examinedEdges,
                0L,
                0L,
                0L,
                0L,
                0L,
                auxBytes
        );
        return new AlgorithmResult(partition, metrics, new int[0], List.of());
    }

    @Override
    public AlgorithmResult executeWithTrace(AdjacencyListGraph graph, int maxTraceVertices) {
        return execute(graph);
    }
}
