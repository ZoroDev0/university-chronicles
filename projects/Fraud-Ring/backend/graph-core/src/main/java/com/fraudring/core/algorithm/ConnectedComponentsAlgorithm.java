package com.fraudring.core.algorithm;

import com.fraudring.core.model.AdjacencyListGraph;

public interface ConnectedComponentsAlgorithm {

    AlgorithmType type();

    /**
     * Executes the algorithm on an already-constructed in-memory graph without tracing overhead.
     */
    AlgorithmResult execute(AdjacencyListGraph graph);

    /**
     * Executes the algorithm and captures step-by-step trace events for small graphs
     * ({@code graph.vertexCount() <= maxTraceVertices}). Trace runs are strictly separate
     * from timed benchmarks so visual instrumentation never contaminates timing.
     */
    AlgorithmResult executeWithTrace(AdjacencyListGraph graph, int maxTraceVertices);
}
