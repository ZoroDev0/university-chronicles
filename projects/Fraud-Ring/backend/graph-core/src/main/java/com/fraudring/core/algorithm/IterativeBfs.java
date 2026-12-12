package com.fraudring.core.algorithm;

import com.fraudring.core.model.AdjacencyListGraph;
import com.fraudring.core.model.ComponentPartition;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Objects;

/**
 * Iterative Breadth-First Search (BFS) for undirected connected components.
 *
 * <p>Complexity:
 * <ul>
 *   <li>Time: O(V + E) — each vertex is enqueued and dequeued exactly once; every undirected
 *       adjacency entry is examined once per endpoint (2|E| edge examinations).</li>
 *   <li>Auxiliary space: O(V) — primitive FIFO {@code int[] queue} with {@code head}/{@code tail}
 *       indices (zero boxing overhead), {@code boolean[] visited}, {@code int[] componentId},
 *       and {@code int[] traversalOrder}.</li>
 * </ul>
 */
public final class IterativeBfs implements ConnectedComponentsAlgorithm {

    @Override
    public AlgorithmType type() {
        return AlgorithmType.BFS;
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
        int[] queue = new int[n];
        int[] traversalOrder = new int[n];

        int orderPos = 0;
        int currentComponent = 0;
        long visitedCount = 0;
        long examinedEdges = 0;
        long queueEnqueues = 0;

        for (int start = 0; start < n; start++) {
            if (visited[start]) {
                continue;
            }
            int head = 0;
            int tail = 0;
            visited[start] = true;
            queue[tail++] = start;
            queueEnqueues++;

            if (captureTrace) {
                trace.add(new TraceEvent(++traceStep, "START_COMPONENT_ENQUEUE", start, -1, currentComponent, snapshot(queue, head, tail)));
            }

            while (head < tail) {
                int u = queue[head++];
                componentId[u] = currentComponent;
                traversalOrder[orderPos++] = u;
                visitedCount++;

                if (captureTrace) {
                    trace.add(new TraceEvent(++traceStep, "DEQUEUE_VISIT", u, -1, currentComponent, snapshot(queue, head, tail)));
                }

                int[] neighbors = graph.undirectedNeighbors(u);
                for (int w : neighbors) {
                    examinedEdges++;
                    if (!visited[w]) {
                        visited[w] = true;
                        queue[tail++] = w;
                        queueEnqueues++;
                        if (captureTrace) {
                            trace.add(new TraceEvent(++traceStep, "ENQUEUE_NEIGHBOR", u, w, currentComponent, snapshot(queue, head, tail)));
                        }
                    }
                }
            }
            currentComponent++;
        }

        long elapsedNs = System.nanoTime() - startNs;

        ComponentPartition partition = ComponentPartition.fromRawLabels(componentId);
        long auxBytes = 64L + (long) n * 13L;
        ExecutionMetrics metrics = new ExecutionMetrics(
                AlgorithmType.BFS,
                elapsedNs,
                n,
                graph.undirectedEdgeCount(),
                partition.componentCount(),
                visitedCount,
                examinedEdges,
                queueEnqueues,
                0L,
                0L,
                0L,
                0L,
                auxBytes
        );
        return new AlgorithmResult(partition, metrics, traversalOrder, trace);
    }

    private static List<Integer> snapshot(int[] queue, int head, int tail) {
        List<Integer> list = new ArrayList<>(tail - head);
        for (int i = head; i < tail; i++) {
            list.add(queue[i]);
        }
        return list;
    }
}
