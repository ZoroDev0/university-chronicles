package com.fraudring.core.incremental;

import com.fraudring.core.algorithm.AlgorithmResult;
import com.fraudring.core.algorithm.DisjointSetUnion;
import com.fraudring.core.algorithm.IterativeBfs;
import com.fraudring.core.algorithm.IterativeDfs;
import com.fraudring.core.model.AdjacencyListGraph;
import com.fraudring.core.model.ComponentPartition;
import com.fraudring.core.model.GraphDirectionality;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Objects;

/**
 * Compares online incremental edge insertion via {@link DisjointSetUnion} against
 * full graph reconstruction + {@link IterativeDfs} and {@link IterativeBfs} recomputation.
 *
 * <p>Architectural note: DSU supports dynamic edge insertions in amortized O(alpha(V)) time
 * per edge, whereas arbitrary edge deletions are NOT supported natively by standard DSU and
 * require rebuilding the graph or maintaining specialized dynamic-connectivity structures.
 */
public final class IncrementalConnectivityRunner {

    private final IterativeDfs dfs = new IterativeDfs();
    private final IterativeBfs bfs = new IterativeBfs();

    public record IncrementalSummary(
            int vertexCount,
            int totalInsertedEdges,
            int initialComponentCount,
            int finalComponentCount,
            long totalDsuTimeNs,
            long totalDfsRebuildTimeNs,
            long totalBfsRebuildTimeNs,
            long successfulUnions,
            long redundantUnions,
            boolean allStepsVerifiedEquivalent,
            List<IncrementalStepResult> steps
    ) {
    }

    public IncrementalSummary runSequence(
            List<String> vertexIds,
            List<int[]> orderedEdgePairs,
            boolean compareWithRebuilds
    ) {
        Objects.requireNonNull(vertexIds, "vertexIds");
        Objects.requireNonNull(orderedEdgePairs, "orderedEdgePairs");

        int n = vertexIds.size();
        int m = orderedEdgePairs.size();
        DisjointSetUnion dsu = DisjointSetUnion.create(n);

        int[] accumulatedSources = new int[m];
        int[] accumulatedTargets = new int[m];

        List<IncrementalStepResult> steps = new ArrayList<>(m);
        long totalDsuNs = 0;
        long totalDfsNs = 0;
        long totalBfsNs = 0;
        boolean allEquivalent = true;

        for (int i = 0; i < m; i++) {
            int[] pair = orderedEdgePairs.get(i);
            int u = pair[0];
            int v = pair[1];
            accumulatedSources[i] = u;
            accumulatedTargets[i] = v;

            // Measure pure DSU incremental update separately from verification/rebuilds
            long dsuStart = System.nanoTime();
            boolean merged = (u != v) && dsu.union(u, v);
            long dsuElapsed = System.nanoTime() - dsuStart;
            totalDsuNs += dsuElapsed;

            long dfsRebuildNs = 0;
            long bfsRebuildNs = 0;
            boolean stepEquivalent = true;

            if (compareWithRebuilds) {
                int currentEdgeCount = i + 1;
                int[] curSrc = Arrays.copyOf(accumulatedSources, currentEdgeCount);
                int[] curTgt = Arrays.copyOf(accumulatedTargets, currentEdgeCount);

                long dfsStart = System.nanoTime();
                AdjacencyListGraph rebuiltForDfs = AdjacencyListGraph.fromIndexedEdges(
                        n, curSrc, curTgt, GraphDirectionality.UNDIRECTED);
                AlgorithmResult dfsRes = dfs.execute(rebuiltForDfs);
                dfsRebuildNs = System.nanoTime() - dfsStart;
                totalDfsNs += dfsRebuildNs;

                long bfsStart = System.nanoTime();
                AdjacencyListGraph rebuiltForBfs = AdjacencyListGraph.fromIndexedEdges(
                        n, curSrc, curTgt, GraphDirectionality.UNDIRECTED);
                AlgorithmResult bfsRes = bfs.execute(rebuiltForBfs);
                bfsRebuildNs = System.nanoTime() - bfsStart;
                totalBfsNs += bfsRebuildNs;

                ComponentPartition dsuPartition = dsu.toPartition();
                stepEquivalent = dsuPartition.hasEquivalentPartition(dfsRes.partition())
                        && dsuPartition.hasEquivalentPartition(bfsRes.partition());
                allEquivalent &= stepEquivalent;
            }

            steps.add(new IncrementalStepResult(
                    i + 1,
                    u,
                    v,
                    vertexIds.get(u),
                    vertexIds.get(v),
                    merged,
                    dsu.componentCount(),
                    dsuElapsed,
                    dfsRebuildNs,
                    bfsRebuildNs,
                    stepEquivalent
            ));
        }

        return new IncrementalSummary(
                n,
                m,
                n,
                dsu.componentCount(),
                totalDsuNs,
                totalDfsNs,
                totalBfsNs,
                dsu.successfulUnions(),
                dsu.redundantUnions(),
                allEquivalent,
                List.copyOf(steps)
        );
    }
}
