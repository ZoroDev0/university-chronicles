package com.fraudring.core.algorithm;

import com.fraudring.core.incremental.IncrementalConnectivityRunner;
import com.fraudring.core.model.AdjacencyListGraph;
import com.fraudring.core.model.GraphDirectionality;
import com.fraudring.core.validation.ComponentPartitionValidator;
import com.fraudring.core.validation.ValidationReport;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Loads every supplied Phase 2 synthetic fixture from datasets/samples/ and proves
 * exact structural metrics and 4-way partition equivalence (DFS, BFS, DSU, Baseline).
 */
class SyntheticFixturesEquivalenceTest {

    private final IterativeDfs dfs = new IterativeDfs();
    private final IterativeBfs bfs = new IterativeBfs();
    private final DisjointSetUnion dsu = new DisjointSetUnion();
    private final RepeatedReachabilityBaseline baseline = new RepeatedReachabilityBaseline();

    private static Path resolveSamplesDir() {
        Path direct = Path.of("..", "..", "datasets", "samples").normalize();
        if (Files.isDirectory(direct)) {
            return direct;
        }
        Path fromBackend = Path.of("..", "datasets", "samples").normalize();
        if (Files.isDirectory(fromBackend)) {
            return fromBackend;
        }
        Path fromRoot = Path.of("datasets", "samples").normalize();
        if (Files.isDirectory(fromRoot)) {
            return fromRoot;
        }
        throw new IllegalStateException("Unable to locate datasets/samples directory from " + Path.of("").toAbsolutePath());
    }

    private static AdjacencyListGraph loadFixture(String slug) throws IOException {
        Path dir = resolveSamplesDir();
        Path nodesFile = dir.resolve(slug + "_nodes.csv");
        Path edgesFile = dir.resolve(slug + "_edges.csv");
        assertTrue(Files.exists(nodesFile), "Missing nodes fixture: " + nodesFile);
        assertTrue(Files.exists(edgesFile), "Missing edges fixture: " + edgesFile);

        AdjacencyListGraph.Builder builder = AdjacencyListGraph.builder(GraphDirectionality.UNDIRECTED);

        List<String> nodeLines = Files.readAllLines(nodesFile);
        for (int i = 1; i < nodeLines.size(); i++) {
            String line = nodeLines.get(i).trim();
            if (line.isEmpty()) {
                continue;
            }
            String[] cols = line.split(",");
            builder.addVertex(cols[0].trim());
        }

        List<String> edgeLines = Files.readAllLines(edgesFile);
        for (int i = 1; i < edgeLines.size(); i++) {
            String line = edgeLines.get(i).trim();
            if (line.isEmpty()) {
                continue;
            }
            String[] cols = line.split(",");
            builder.addEdge(
                    cols[0].trim(),
                    cols[1].trim(),
                    cols[2].trim(),
                    null,
                    Double.parseDouble(cols[3].trim()),
                    Long.parseLong(cols[4].trim())
            );
        }
        return builder.build();
    }

    @ParameterizedTest(name = "{0}: V={1}, E_unique={2}, CC={3}, isolated={4}, largest={5}")
    @CsvSource({
            "synth_empty_v0_seed1,            0,   0,  0,  0,  0",
            "synth_isolated_v12_seed101,     12,   0, 12, 12,  1",
            "synth_chain_v15_seed102,        15,  14,  1,  0, 15",
            "synth_star_v16_seed103,         16,  15,  1,  0, 16",
            "synth_clusters_v30_seed104,     30,  28, 10,  6,  8",
            "synth_incremental_demo_v4_seed105, 4, 4,  1,  0,  4",
            "synth_mixed_realistic_v120_seed42, 120, 199, 20, 14, 35"
    })
    void allFourAlgorithmsMatchVerifiedFixtureGroundTruth(
            String slug,
            int expectedVertices,
            int expectedUniqueEdges,
            int expectedComponents,
            int expectedIsolated,
            int expectedLargest
    ) throws IOException {
        AdjacencyListGraph graph = loadFixture(slug);

        assertEquals(expectedVertices, graph.vertexCount(), "vertex count for " + slug);
        assertEquals(expectedUniqueEdges, graph.undirectedEdgeCount(), "unique undirected edges for " + slug);

        Map<AlgorithmType, AlgorithmResult> results = new EnumMap<>(AlgorithmType.class);
        results.put(AlgorithmType.DFS, dfs.execute(graph));
        results.put(AlgorithmType.BFS, bfs.execute(graph));
        results.put(AlgorithmType.DSU, dsu.execute(graph));
        results.put(AlgorithmType.BASELINE, baseline.execute(graph));

        ValidationReport report = ComponentPartitionValidator.validateAllEquivalent(graph, results);
        assertTrue(report.valid(), () -> "Validation failed for " + slug + ": " + report.violations());

        for (AlgorithmResult res : results.values()) {
            assertEquals(expectedComponents, res.partition().componentCount(), "componentCount for " + slug);
            assertEquals(expectedIsolated, res.partition().isolatedVertexCount(), "isolatedCount for " + slug);
            assertEquals(expectedLargest, res.partition().largestComponentSize(), "largestComponent for " + slug);
        }
    }

    @Test
    void canonicalIncrementalDemoMatchesBriefSection8ExactProgression() {
        IncrementalConnectivityRunner runner = new IncrementalConnectivityRunner();
        List<String> vertices = List.of("A", "B", "C", "D");
        List<int[]> edges = List.of(
                new int[]{0, 1}, // A-B -> 3 components
                new int[]{1, 2}, // B-C -> 2 components
                new int[]{0, 2}, // A-C -> still 2 components (redundant!)
                new int[]{2, 3}  // C-D -> 1 component
        );

        IncrementalConnectivityRunner.IncrementalSummary summary = runner.runSequence(vertices, edges, true);

        assertTrue(summary.allStepsVerifiedEquivalent());
        assertEquals(4, summary.initialComponentCount());
        assertEquals(1, summary.finalComponentCount());
        assertEquals(3, summary.successfulUnions());
        assertEquals(1, summary.redundantUnions());

        assertEquals(3, summary.steps().get(0).componentCountAfter());
        assertTrue(summary.steps().get(0).mergedComponents());
        assertEquals(2, summary.steps().get(1).componentCountAfter());
        assertTrue(summary.steps().get(1).mergedComponents());
        assertEquals(2, summary.steps().get(2).componentCountAfter());
        assertFalse(summary.steps().get(2).mergedComponents());
        assertEquals(1, summary.steps().get(3).componentCountAfter());
        assertTrue(summary.steps().get(3).mergedComponents());
    }
}
