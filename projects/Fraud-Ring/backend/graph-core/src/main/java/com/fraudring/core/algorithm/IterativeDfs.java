package com.fraudring.core.algorithm;

import com.fraudring.core.model.AdjacencyListGraph;
import com.fraudring.core.model.ComponentPartition;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Objects;

/**
 * Iterative Depth-First Search (DFS) for undirected connected components.
 *
 * <p>Complexity:
 * <ul>
 *   <li>Time: O(V + E) — each vertex is discovered and popped exactly once; each undirected
 *       adjacency entry is scanned once per endpoint (2|E| edge examinations).</li>
 *   <li>Auxiliary space: O(V) — primitive {@code boolean[] visited}, {@code int[] stack},
 *       {@code int[] componentId}, and {@code int[] traversalOrder}. Pre-marking vertices upon
 *       stack push strictly bounds stack height to V and eliminates recursion stack overflow
 *       even on 100,000+ vertex chain topologies.</li>
 * </ul>
 */
public final class IterativeDfs implements ConnectedComponentsAlgorithm {

    @Override
    public AlgorithmType type() {
        return AlgorithmType.DFS;
    }

    @Override
    public AlgorithmResult execute(AdjacencyListGraph graph) {
        Objects.requireNonNull(graph, "graph");
        return runInternal(graph, false);
    }

    @Override
    public AlgorithmResult executeWithTrace(AdjacencyListGraph graph, int maxTraceVertices) {
        Objects.requireNonNull(graph, "graph");
        if (graph.vertexCount() > maxTraceVertices) {
            throw new IllegalArgumentException(
                    "Visual tracing is limited to <= " + maxTraceVertices + " vertices; graph has " + graph.vertexCount());
        }
        return runInternal(graph, true);
    }

    private AlgorithmResult runInternal(AdjacencyListGraph graph, boolean captureTrace) {
        int n = graph.vertexCount();
        List<TraceEvent> trace = captureTrace ? new ArrayList<>() : null;
        int traceStep = 0;

        long startNs = System.nanoTime();

        boolean[] visited = new boolean[n];
        int[] componentId = new int[n];
        Arrays.fill(componentId, -1);
        int[] stack = new int[n];
        int[] traversalOrder = new int[n];

        int orderPos = 0;
        int currentComponent = 0;
        long visitedCount = 0;
        long examinedEdges = 0;
        long stackPushes = 0;

        for (int start = 0; start < n; start++) {
            if (visited[start]) {
                continue;
            }
            int top = 0;
            visited[start] = true;
            stack[top++] = start;
            stackPushes++;

            if (captureTrace) {
                trace.add(new TraceEvent(++traceStep, "START_COMPONENT_PUSH", start, -1, currentComponent, snapshot(stack, top)));
            }

            while (top > 0) {
                int u = stack[--top];
                componentId[u] = currentComponent;
                traversalOrder[orderPos++] = u;
                visitedCount++;

                if (captureTrace) {
                    trace.add(new TraceEvent(++traceStep, "POP_VISIT", u, -1, currentComponent, snapshot(stack, top)));
                }

                int[] neighbors = graph.undirectedNeighbors(u);
                // Iterate in reverse so lower-index neighbors are popped first (deterministic order)
                for (int i = neighbors.length - 1; i >= 0; i--) {
                    int w = neighbors[i];
                    examinedEdges++;
                    if (!visited[w]) {
                        visited[w] = true;
                        stack[top++] = w;
                        stackPushes++;
                        if (captureTrace) {
                            trace.add(new TraceEvent(++traceStep, "PUSH_NEIGHBOR", u, w, currentComponent, snapshot(stack, top)));
                        }
                    }
                }
            }
            currentComponent++;
        }

        long elapsedNs = System.nanoTime() - startNs;

        ComponentPartition partition = ComponentPartition.fromRawLabels(componentId);
        // Auxiliary arrays: boolean[n] (1B) + 3 * int[n] (12B) + object headers (~64B)
        long auxBytes = 64L + (long) n * 13L;
        ExecutionMetrics metrics = new ExecutionMetrics(
                AlgorithmType.DFS,
                elapsedNs,
                n,
                graph.undirectedEdgeCount(),
                partition.componentCount(),
                visitedCount,
                examinedEdges,
                stackPushes,
                0L,
                0L,
                0L,
                0L,
                auxBytes
        );
        return new AlgorithmResult(partition, metrics, traversalOrder, trace);
    }

    private static List<Integer> snapshot(int[] stack, int top) {
        List<Integer> list = new ArrayList<>(top);
        for (int i = 0; i < top; i++) {
            list.add(stack[i]);
        }
        return list;
    }
}
