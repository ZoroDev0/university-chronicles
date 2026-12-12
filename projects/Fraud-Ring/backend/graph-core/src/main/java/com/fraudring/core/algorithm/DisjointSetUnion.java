package com.fraudring.core.algorithm;

import com.fraudring.core.model.AdjacencyListGraph;
import com.fraudring.core.model.ComponentPartition;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Objects;

/**
 * Disjoint Set Union (Union-Find) with iterative full path compression and union by size.
 *
 * <p>Complexity:
 * <ul>
 *   <li>Amortized time per {@code find}/{@code union}: O(alpha(V)), where alpha is the
 *       inverse Ackermann function (alpha(V) <= 4 for all practical graph sizes).</li>
 *   <li>Batch connected components over E edges: O((V + E) * alpha(V)).</li>
 *   <li>Space: O(V) — primitive {@code int[] parent} and {@code int[] size} arrays (~8V bytes).</li>
 * </ul>
 *
 * <p>Supports both batch graph execution (via {@link ConnectedComponentsAlgorithm}) and
 * incremental online edge insertion via {@link #create(int)} / {@link #union(int, int)}.
 * Note: DSU natively supports insertions only; arbitrary edge deletions require graph
 * reconstruction or specialized dynamic-connectivity structures.
 */
public final class DisjointSetUnion implements ConnectedComponentsAlgorithm {

    private final int vertexCount;
    private final int[] parent;
    private final int[] size;
    private int componentCount;
    private long findOps;
    private long unionOps;
    private long successfulUnions;
    private long redundantUnions;

    /**
     * Stateless algorithm adapter constructor for batch execution via {@link #execute(AdjacencyListGraph)}.
     */
    public DisjointSetUnion() {
        this(0);
    }

    private DisjointSetUnion(int vertexCount) {
        if (vertexCount < 0) {
            throw new IllegalArgumentException("vertexCount must be >= 0");
        }
        this.vertexCount = vertexCount;
        this.parent = new int[vertexCount];
        this.size = new int[vertexCount];
        this.componentCount = vertexCount;
        for (int i = 0; i < vertexCount; i++) {
            this.parent[i] = i;
            this.size[i] = 1;
        }
    }

    /**
     * Creates a stateful DSU instance initialized with {@code vertexCount} isolated singleton sets.
     */
    public static DisjointSetUnion create(int vertexCount) {
        return new DisjointSetUnion(vertexCount);
    }

    /**
     * Iterative two-pass path compression: finds root of {@code x} and points every
     * node along the traversed path directly to the root without call-stack recursion.
     */
    public int find(int x) {
        findOps++;
        int root = x;
        while (parent[root] != root) {
            root = parent[root];
        }
        int curr = x;
        while (parent[curr] != root) {
            int next = parent[curr];
            parent[curr] = root;
            curr = next;
        }
        return root;
    }

    /**
     * Unions the sets containing {@code u} and {@code v} using union by size.
     *
     * @return {@code true} if two distinct components were merged; {@code false} if {@code u}
     *         and {@code v} were already in the same component (redundant union).
     */
    public boolean union(int u, int v) {
        unionOps++;
        int rootU = find(u);
        int rootV = find(v);
        if (rootU == rootV) {
            redundantUnions++;
            return false;
        }
        // Attach smaller tree beneath larger tree (tie-break deterministically by smaller root index)
        if (size[rootU] < size[rootV] || (size[rootU] == size[rootV] && rootU > rootV)) {
            int tmp = rootU;
            rootU = rootV;
            rootV = tmp;
        }
        parent[rootV] = rootU;
        size[rootU] += size[rootV];
        componentCount--;
        successfulUnions++;
        return true;
    }

    public int vertexCount() {
        return vertexCount;
    }

    public int componentCount() {
        return componentCount;
    }

    public int componentSize(int vertex) {
        return size[find(vertex)];
    }

    public long findOps() {
        return findOps;
    }

    public long unionOps() {
        return unionOps;
    }

    public long successfulUnions() {
        return successfulUnions;
    }

    public long redundantUnions() {
        return redundantUnions;
    }

    public int[] parentArrayCopy() {
        return Arrays.copyOf(parent, parent.length);
    }

    public int[] sizeArrayCopy() {
        return Arrays.copyOf(size, size.length);
    }

    /**
     * Materializes the current DSU state into a canonical {@link ComponentPartition}.
     */
    public ComponentPartition toPartition() {
        int[] roots = new int[vertexCount];
        for (int v = 0; v < vertexCount; v++) {
            roots[v] = find(v);
        }
        return ComponentPartition.fromRawLabels(roots);
    }

    @Override
    public AlgorithmType type() {
        return AlgorithmType.DSU;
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
        int edgeRecords = graph.validEdgeRecordCount();
        List<TraceEvent> trace = captureTrace ? new ArrayList<>() : null;
        int traceStep = 0;

        long startNs = System.nanoTime();

        DisjointSetUnion dsu = DisjointSetUnion.create(n);
        if (captureTrace) {
            trace.add(new TraceEvent(++traceStep, "INIT_SINGLETONS", -1, -1, dsu.componentCount(), toList(dsu.parent)));
        }

        for (int i = 0; i < edgeRecords; i++) {
            int u = graph.edgeSource(i);
            int v = graph.edgeTarget(i);
            boolean merged = dsu.union(u, v);
            if (captureTrace) {
                trace.add(new TraceEvent(
                        ++traceStep,
                        merged ? "UNION_MERGED" : "UNION_REDUNDANT",
                        u,
                        v,
                        dsu.componentCount(),
                        toList(dsu.parent)
                ));
            }
        }

        int[] roots = new int[n];
        for (int v = 0; v < n; v++) {
            roots[v] = dsu.find(v);
        }

        long elapsedNs = System.nanoTime() - startNs;

        ComponentPartition partition = ComponentPartition.fromRawLabels(roots);
        // parent[n] (4B) + size[n] (4B) + roots[n] (4B) + object headers (~48B)
        long auxBytes = 48L + (long) n * 12L;
        ExecutionMetrics metrics = new ExecutionMetrics(
                AlgorithmType.DSU,
                elapsedNs,
                n,
                graph.undirectedEdgeCount(),
                partition.componentCount(),
                n,
                edgeRecords,
                0L,
                dsu.findOps(),
                dsu.unionOps(),
                dsu.successfulUnions(),
                dsu.redundantUnions(),
                auxBytes
        );
        return new AlgorithmResult(partition, metrics, new int[0], trace);
    }

    private static List<Integer> toList(int[] arr) {
        List<Integer> list = new ArrayList<>(arr.length);
        for (int v : arr) {
            list.add(v);
        }
        return list;
    }
}
