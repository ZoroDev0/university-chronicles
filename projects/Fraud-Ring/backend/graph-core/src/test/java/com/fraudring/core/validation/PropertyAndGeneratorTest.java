package com.fraudring.core.validation;

import com.fraudring.core.algorithm.*;
import com.fraudring.core.generator.DeterministicGraphGenerator;
import com.fraudring.core.generator.SyntheticGraphConfig;
import com.fraudring.core.generator.TopologyType;
import com.fraudring.core.model.AdjacencyListGraph;
import com.fraudring.core.model.ComponentPartition;
import com.fraudring.core.model.GraphDirectionality;
import org.junit.jupiter.api.Test;

import java.util.EnumMap;
import java.util.Map;
import java.util.Random;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Deterministic randomized / property-based verification of graph invariants,
 * 4-way algorithm equivalence, edge-addition monotonicity, duplicate invariance,
 * and deterministic synthetic generation across all 8 topologies.
 */
class PropertyAndGeneratorTest {

    private final IterativeDfs dfs = new IterativeDfs();
    private final IterativeBfs bfs = new IterativeBfs();
    private final DisjointSetUnion dsu = new DisjointSetUnion();
    private final RepeatedReachabilityBaseline baseline = new RepeatedReachabilityBaseline();

    @Test
    void randomizedPropertySuiteVerifiesFourWayEquivalenceAcross50DeterministicGraphs() {
        Random master = new Random(987654321L);
        for (int trial = 0; trial < 50; trial++) {
            int n = 5 + master.nextInt(150);
            int maxEdges = n * (n - 1) / 2;
            int m = Math.min(maxEdges, master.nextInt(n * 3 + 1));

            int[] src = new int[m];
            int[] tgt = new int[m];
            for (int i = 0; i < m; i++) {
                src[i] = master.nextInt(n);
                tgt[i] = master.nextInt(n); // intentionally allows self-loops & duplicates
            }

            GraphDirectionality dir = (trial % 2 == 0) ? GraphDirectionality.UNDIRECTED : GraphDirectionality.DIRECTED;
            AdjacencyListGraph graph = AdjacencyListGraph.fromIndexedEdges(n, src, tgt, dir);

            Map<AlgorithmType, AlgorithmResult> results = new EnumMap<>(AlgorithmType.class);
            results.put(AlgorithmType.DFS, dfs.execute(graph));
            results.put(AlgorithmType.BFS, bfs.execute(graph));
            results.put(AlgorithmType.DSU, dsu.execute(graph));
            results.put(AlgorithmType.BASELINE, baseline.execute(graph));

            ValidationReport report = ComponentPartitionValidator.validateAllEquivalent(graph, results);
            assertTrue(report.valid(), "Trial " + trial + " failed: " + report.violations());
        }
    }

    @Test
    void addingEdgesNeverIncreasesComponentCountAndDuplicateEdgesNeverChangePartition() {
        Random rng = new Random(424242L);
        int n = 40;
        int steps = 100;
        int[] src = new int[steps];
        int[] tgt = new int[steps];

        ComponentPartition previous = dfs.execute(
                AdjacencyListGraph.fromIndexedEdges(n, new int[0], new int[0], GraphDirectionality.UNDIRECTED)
        ).partition();
        assertEquals(n, previous.componentCount());

        for (int i = 0; i < steps; i++) {
            src[i] = rng.nextInt(n);
            tgt[i] = rng.nextInt(n);

            int[] curSrc = java.util.Arrays.copyOf(src, i + 1);
            int[] curTgt = java.util.Arrays.copyOf(tgt, i + 1);
            AdjacencyListGraph currentGraph = AdjacencyListGraph.fromIndexedEdges(
                    n, curSrc, curTgt, GraphDirectionality.UNDIRECTED);

            ComponentPartition currentDfs = dfs.execute(currentGraph).partition();
            ComponentPartition currentDsu = dsu.execute(currentGraph).partition();

            assertTrue(currentDfs.hasEquivalentPartition(currentDsu));
            assertTrue(
                    ComponentPartitionValidator.isEdgeAdditionMonotonic(previous, currentDfs),
                    "Component count increased at edge step " + i
            );

            // Also verify duplicating and reversing the edge produces an identical partition
            int[] dupSrc = java.util.Arrays.copyOf(curSrc, i + 3);
            int[] dupTgt = java.util.Arrays.copyOf(curTgt, i + 3);
            dupSrc[i + 1] = src[i];
            dupTgt[i + 1] = tgt[i];
            dupSrc[i + 2] = tgt[i];
            dupTgt[i + 2] = src[i];
            AdjacencyListGraph dupGraph = AdjacencyListGraph.fromIndexedEdges(
                    n, dupSrc, dupTgt, GraphDirectionality.UNDIRECTED);
            assertTrue(ComponentPartitionValidator.isDuplicateEdgeInvariant(currentDfs, dsu.execute(dupGraph).partition()));

            previous = currentDfs;
        }
    }

    @Test
    void deterministicGeneratorReproducesIdenticalGraphsAcrossAllEightTopologies() {
        SyntheticGraphConfig[] configs = new SyntheticGraphConfig[]{
                new SyntheticGraphConfig("Iso", 20, 0, 11L, TopologyType.ISOLATED_VERTICES, 0, 100.0, 0.0, null),
                new SyntheticGraphConfig("Single", 30, 60, 12L, TopologyType.SINGLE_LARGE_COMPONENT, 1, 0.0, 5.0, null),
                new SyntheticGraphConfig("Clusters", 40, 80, 13L, TopologyType.MULTIPLE_DISCONNECTED_CLUSTERS, 4, 10.0, 5.0, null),
                new SyntheticGraphConfig("Sparse", 50, 45, 14L, TopologyType.SPARSE_RANDOM, 0, 10.0, 2.0, null),
                new SyntheticGraphConfig("Dense", 20, 140, 15L, TopologyType.DENSE_GRAPH, 0, 0.0, 0.0, null),
                new SyntheticGraphConfig("Star", 25, 24, 16L, TopologyType.STAR, 1, 0.0, 0.0, null),
                new SyntheticGraphConfig("Chain", 25, 24, 17L, TopologyType.LONG_CHAIN, 1, 0.0, 0.0, null),
                new SyntheticGraphConfig("Mixed", 60, 120, 18L, TopologyType.MIXED_REALISTIC, 4, 10.0, 4.0, null)
        };

        for (SyntheticGraphConfig cfg : configs) {
            AdjacencyListGraph g1 = DeterministicGraphGenerator.generate(cfg);
            AdjacencyListGraph g2 = DeterministicGraphGenerator.generate(cfg);

            assertEquals(g1.vertexCount(), g2.vertexCount());
            assertEquals(g1.undirectedEdgeCount(), g2.undirectedEdgeCount());
            assertEquals(g1.rawEdgeCount(), g2.rawEdgeCount());
            for (int v = 0; v < g1.vertexCount(); v++) {
                assertArrayEquals(g1.undirectedNeighbors(v), g2.undirectedNeighbors(v),
                        "Non-deterministic adjacency for " + cfg.topology());
            }

            Map<AlgorithmType, AlgorithmResult> results = new EnumMap<>(AlgorithmType.class);
            results.put(AlgorithmType.DFS, dfs.execute(g1));
            results.put(AlgorithmType.BFS, bfs.execute(g1));
            results.put(AlgorithmType.DSU, dsu.execute(g1));
            results.put(AlgorithmType.BASELINE, baseline.execute(g1));

            ValidationReport report = ComponentPartitionValidator.validateAllEquivalent(g1, results);
            assertTrue(report.valid(), "Generator topology " + cfg.topology() + " failed validation: " + report.violations());
        }
    }

    @Test
    void syntheticConfigRejectsMathematicallyImpossibleParameters() {
        // Exceeding simple undirected capacity C(10, 2) = 45
        assertThrows(IllegalArgumentException.class, () ->
                new SyntheticGraphConfig("BadDense", 10, 46, 1L, TopologyType.DENSE_GRAPH, 0, 0.0, 0.0, null));
        // Single connected component needs at least V - 1 = 9 edges
        assertThrows(IllegalArgumentException.class, () ->
                new SyntheticGraphConfig("BadSingle", 10, 8, 1L, TopologyType.SINGLE_LARGE_COMPONENT, 1, 0.0, 0.0, null));
        // Isolated vertices must have 0 edges
        assertThrows(IllegalArgumentException.class, () ->
                new SyntheticGraphConfig("BadIso", 10, 1, 1L, TopologyType.ISOLATED_VERTICES, 0, 100.0, 0.0, null));
        // Star needs exactly V - 1 edges
        assertThrows(IllegalArgumentException.class, () ->
                new SyntheticGraphConfig("BadStar", 10, 12, 1L, TopologyType.STAR, 1, 0.0, 0.0, null));
    }
}
