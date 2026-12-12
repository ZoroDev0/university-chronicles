package com.fraudring.core.algorithm;

import com.fraudring.core.generator.DeterministicGraphGenerator;
import com.fraudring.core.generator.SyntheticGraphConfig;
import com.fraudring.core.generator.TopologyType;
import com.fraudring.core.model.AdjacencyListGraph;
import com.fraudring.core.model.ComponentPartition;
import com.fraudring.core.model.GraphDirectionality;
import com.fraudring.core.model.ProjectionMode;
import com.fraudring.core.validation.ComponentPartitionValidator;
import com.fraudring.core.validation.ValidationReport;
import org.junit.jupiter.api.Test;

import java.util.EnumMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class ConnectedComponentsAlgorithmsTest {

    private final IterativeDfs dfs = new IterativeDfs();
    private final IterativeBfs bfs = new IterativeBfs();
    private final DisjointSetUnion dsu = new DisjointSetUnion();
    private final RepeatedReachabilityBaseline baseline = new RepeatedReachabilityBaseline();

    private Map<AlgorithmType, AlgorithmResult> runAllFour(AdjacencyListGraph graph) {
        Map<AlgorithmType, AlgorithmResult> map = new EnumMap<>(AlgorithmType.class);
        map.put(AlgorithmType.DFS, dfs.execute(graph));
        map.put(AlgorithmType.BFS, bfs.execute(graph));
        map.put(AlgorithmType.DSU, dsu.execute(graph));
        map.put(AlgorithmType.BASELINE, baseline.execute(graph));
        return map;
    }

    @Test
    void emptyGraphProducesZeroComponentsAcrossAllAlgorithms() {
        AdjacencyListGraph graph = AdjacencyListGraph.builder(GraphDirectionality.UNDIRECTED).build();
        Map<AlgorithmType, AlgorithmResult> results = runAllFour(graph);

        ValidationReport report = ComponentPartitionValidator.validateAllEquivalent(graph, results);
        assertTrue(report.valid(), () -> "Violations: " + report.violations());
        assertEquals(0, results.get(AlgorithmType.DFS).partition().componentCount());
        assertEquals(0, results.get(AlgorithmType.BFS).metrics().visitedVertices());
        assertEquals(0, results.get(AlgorithmType.DSU).metrics().dsuUnionOps());
    }

    @Test
    void singleVertexProducesOneSingletonComponent() {
        AdjacencyListGraph graph = AdjacencyListGraph.builder(GraphDirectionality.UNDIRECTED)
                .canonicalVertexOrder(true)
                .build();
        // Rebuild with one explicit vertex
        AdjacencyListGraph.Builder b = AdjacencyListGraph.builder(GraphDirectionality.UNDIRECTED);
        b.addVertex("ACC_SOLO");
        graph = b.build();

        Map<AlgorithmType, AlgorithmResult> results = runAllFour(graph);
        ValidationReport report = ComponentPartitionValidator.validateAllEquivalent(graph, results);

        assertTrue(report.valid(), () -> "Violations: " + report.violations());
        assertEquals(1, results.get(AlgorithmType.DFS).partition().componentCount());
        assertEquals(1, results.get(AlgorithmType.DFS).partition().isolatedVertexCount());
        assertEquals(1, results.get(AlgorithmType.DFS).partition().largestComponentSize());
    }

    @Test
    void multipleIsolatedVerticesFormSingletonComponents() {
        AdjacencyListGraph.Builder b = AdjacencyListGraph.builder(GraphDirectionality.UNDIRECTED);
        for (int i = 0; i < 15; i++) {
            b.addVertex("ISO_" + i);
        }
        AdjacencyListGraph graph = b.build();

        Map<AlgorithmType, AlgorithmResult> results = runAllFour(graph);
        ValidationReport report = ComponentPartitionValidator.validateAllEquivalent(graph, results);

        assertTrue(report.valid(), () -> "Violations: " + report.violations());
        assertEquals(15, graph.isolatedVertexCount());
        assertEquals(15, results.get(AlgorithmType.DSU).partition().componentCount());
        assertEquals(15, results.get(AlgorithmType.DSU).partition().isolatedVertexCount());
    }

    @Test
    void fullyConnectedCompleteGraphFormsSingleComponent() {
        int n = 15;
        AdjacencyListGraph.Builder b = AdjacencyListGraph.builder(GraphDirectionality.UNDIRECTED);
        for (int i = 0; i < n; i++) {
            for (int j = i + 1; j < n; j++) {
                b.addEdge("N" + i, "N" + j);
            }
        }
        AdjacencyListGraph graph = b.build();

        Map<AlgorithmType, AlgorithmResult> results = runAllFour(graph);
        ValidationReport report = ComponentPartitionValidator.validateAllEquivalent(graph, results);

        assertTrue(report.valid(), () -> "Violations: " + report.violations());
        assertEquals(1, results.get(AlgorithmType.DFS).partition().componentCount());
        assertEquals(n, results.get(AlgorithmType.DFS).partition().largestComponentSize());
        assertEquals(n - 1, results.get(AlgorithmType.DSU).metrics().dsuSuccessfulUnions());
        int totalEdges = n * (n - 1) / 2;
        assertEquals(totalEdges - (n - 1), results.get(AlgorithmType.DSU).metrics().dsuRedundantUnions());
    }

    @Test
    void duplicateReverseEdgesAndSelfLoopsDoNotCorruptConnectivity() {
        AdjacencyListGraph clean = AdjacencyListGraph.builder(GraphDirectionality.UNDIRECTED)
                .canonicalVertexOrder(true)
                .addEdge("A", "B")
                .addEdge("B", "C")
                .addEdge("D", "E")
                .build();

        AdjacencyListGraph noisy = AdjacencyListGraph.builder(GraphDirectionality.UNDIRECTED)
                .canonicalVertexOrder(true)
                .addEdge("A", "B")
                .addEdge("A", "B") // exact duplicate
                .addEdge("B", "A") // reverse duplicate
                .addEdge("B", "C")
                .addEdge("C", "B") // reverse duplicate
                .addEdge("A", "A") // self-loop (rejected)
                .addEdge("D", "E")
                .addEdge("E", "E") // self-loop (rejected)
                .build();

        assertEquals(2, noisy.selfLoopRejectedCount());
        assertEquals(3, noisy.undirectedEdgeCount());
        assertEquals(3, noisy.duplicateOrCollapsedEdgeCount());

        Map<AlgorithmType, AlgorithmResult> noisyResults = runAllFour(noisy);
        ValidationReport report = ComponentPartitionValidator.validateAllEquivalent(noisy, noisyResults);
        assertTrue(report.valid(), () -> "Violations: " + report.violations());

        ComponentPartition cleanPart = dfs.execute(clean).partition();
        assertTrue(ComponentPartitionValidator.isDuplicateEdgeInvariant(cleanPart, noisyResults.get(AlgorithmType.DSU).partition()));
        assertEquals(3, noisyResults.get(AlgorithmType.DSU).metrics().dsuSuccessfulUnions());
        assertEquals(3, noisyResults.get(AlgorithmType.DSU).metrics().dsuRedundantUnions());
    }

    @Test
    void directedSignedTrustNetworkPreservesDirectionalityAndProjectsExplicitly() {
        AdjacencyListGraph trustGraph = AdjacencyListGraph.builder(GraphDirectionality.DIRECTED)
                .canonicalVertexOrder(true)
                .addEdge("TRADER_1", "TRADER_2", "TRUST_RATING", (byte) 1, 8.0, 100L)
                .addEdge("TRADER_2", "TRADER_1", "TRUST_RATING", (byte) 1, 7.0, 101L) // reciprocal
                .addEdge("TRADER_2", "TRADER_3", "DISTRUST_RATING", (byte) -1, -9.0, 102L)
                .addEdge("TRADER_4", "TRADER_5", "TRUST_RATING", (byte) 1, 5.0, 103L)
                .build();

        assertEquals(GraphDirectionality.DIRECTED, trustGraph.directionality());
        assertEquals(ProjectionMode.UNDIRECTED_PROJECTION, trustGraph.projectionMode());
        assertEquals(4, trustGraph.rawEdgeCount());
        assertEquals(3, trustGraph.undirectedEdgeCount());
        assertEquals(1, trustGraph.duplicateOrCollapsedEdgeCount());
        assertEquals((byte) -1, trustGraph.originalEdges().get(2).edgeSign());
        assertEquals(-9.0, trustGraph.originalEdges().get(2).weight());

        Map<AlgorithmType, AlgorithmResult> results = runAllFour(trustGraph);
        ValidationReport report = ComponentPartitionValidator.validateAllEquivalent(trustGraph, results);
        assertTrue(report.valid(), () -> "Violations: " + report.violations());
        assertArrayEquals(new int[]{3, 2}, results.get(AlgorithmType.DFS).partition().sortedComponentSizesDescending());
    }

    @Test
    void repeatedDsuUnionsRemainIdempotent() {
        DisjointSetUnion unionFind = DisjointSetUnion.create(5);
        assertEquals(5, unionFind.componentCount());
        assertTrue(unionFind.union(0, 1));
        assertFalse(unionFind.union(0, 1));
        assertFalse(unionFind.union(1, 0));
        assertTrue(unionFind.union(1, 2));
        assertFalse(unionFind.union(0, 2));

        assertEquals(3, unionFind.componentCount());
        assertEquals(2, unionFind.successfulUnions());
        assertEquals(3, unionFind.redundantUnions());
        assertEquals(3, unionFind.componentSize(0));
        assertEquals(3, unionFind.componentSize(2));
        assertEquals(1, unionFind.componentSize(4));
    }

    @Test
    void deepChainOf25000VerticesAvoidsRecursionStackOverflow() {
        int n = 25_000;
        int[] src = new int[n - 1];
        int[] tgt = new int[n - 1];
        for (int i = 0; i < n - 1; i++) {
            src[i] = i;
            tgt[i] = i + 1;
        }
        AdjacencyListGraph chain = AdjacencyListGraph.fromIndexedEdges(n, src, tgt, GraphDirectionality.UNDIRECTED);

        Map<AlgorithmType, AlgorithmResult> results = new EnumMap<>(AlgorithmType.class);
        results.put(AlgorithmType.DFS, dfs.execute(chain));
        results.put(AlgorithmType.BFS, bfs.execute(chain));
        results.put(AlgorithmType.DSU, dsu.execute(chain));

        ValidationReport report = ComponentPartitionValidator.validateAllEquivalent(chain, results);
        assertTrue(report.valid(), () -> "Violations: " + report.violations());
        assertEquals(1, results.get(AlgorithmType.DFS).partition().componentCount());
        assertEquals(n, results.get(AlgorithmType.DFS).partition().largestComponentSize());
    }

    @Test
    void largeGraph100kVerticesProducesEquivalentPartitionsAcrossDfsBfsDsu() {
        SyntheticGraphConfig cfg = new SyntheticGraphConfig(
                "Large Verification 100K",
                100_000,
                250_000,
                2026L,
                TopologyType.MULTIPLE_DISCONNECTED_CLUSTERS,
                10,
                5.0,
                1.0,
                null
        );
        AdjacencyListGraph graph = DeterministicGraphGenerator.generate(cfg);

        Map<AlgorithmType, AlgorithmResult> results = new EnumMap<>(AlgorithmType.class);
        results.put(AlgorithmType.DFS, dfs.execute(graph));
        results.put(AlgorithmType.BFS, bfs.execute(graph));
        results.put(AlgorithmType.DSU, dsu.execute(graph));

        ValidationReport report = ComponentPartitionValidator.validateAllEquivalent(graph, results);
        assertTrue(report.valid(), () -> "Violations: " + report.violations());
        assertEquals(100_000, graph.vertexCount());
        // 10 clusters + 5,000 isolated vertices = 5,010 components
        assertEquals(5_010, results.get(AlgorithmType.DSU).partition().componentCount());
        assertEquals(5_000, results.get(AlgorithmType.DSU).partition().isolatedVertexCount());

        // Baseline must reject 100k graph via its safety guardrail
        assertThrows(IllegalArgumentException.class, () -> baseline.execute(graph));
    }

    @Test
    void visualTraceCapturesStepsForSmallGraphsAndRejectsOversizedGraphs() {
        AdjacencyListGraph small = AdjacencyListGraph.builder(GraphDirectionality.UNDIRECTED)
                .addEdge("A", "B")
                .addEdge("B", "C")
                .addEdge("A", "C")
                .build();

        assertFalse(dfs.executeWithTrace(small, 100).traceEvents().isEmpty());
        assertFalse(bfs.executeWithTrace(small, 100).traceEvents().isEmpty());
        assertFalse(dsu.executeWithTrace(small, 100).traceEvents().isEmpty());

        assertThrows(IllegalArgumentException.class, () -> dfs.executeWithTrace(small, 2));
        assertThrows(IllegalArgumentException.class, () -> bfs.executeWithTrace(small, 2));
        assertThrows(IllegalArgumentException.class, () -> dsu.executeWithTrace(small, 2));
    }
}
