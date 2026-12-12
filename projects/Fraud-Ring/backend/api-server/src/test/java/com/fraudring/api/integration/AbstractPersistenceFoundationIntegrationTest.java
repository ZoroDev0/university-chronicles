package com.fraudring.api.integration;

import com.fraudring.api.dataset.model.DatasetEntity;
import com.fraudring.api.dataset.model.DatasetOriginCategory;
import com.fraudring.api.dataset.model.DatasetStatus;
import com.fraudring.api.dataset.model.GraphProfile;
import com.fraudring.api.dataset.repository.DatasetRepository;
import com.fraudring.api.experiment.model.BenchmarkRunEntity;
import com.fraudring.api.experiment.model.ComponentResultEntity;
import com.fraudring.api.experiment.model.ExperimentEntity;
import com.fraudring.api.experiment.model.ExperimentStatus;
import com.fraudring.api.experiment.model.ExperimentType;
import com.fraudring.api.experiment.repository.BenchmarkRunRepository;
import com.fraudring.api.experiment.repository.ComponentResultRepository;
import com.fraudring.api.experiment.repository.ExperimentRepository;
import com.fraudring.api.graph.model.GraphEdgeEntity;
import com.fraudring.api.graph.model.GraphNodeEntity;
import com.fraudring.api.graph.repository.GraphEdgeRepository;
import com.fraudring.api.graph.repository.GraphNodeRepository;
import com.fraudring.api.graph.service.GraphMaterializationService;
import com.fraudring.core.algorithm.*;
import com.fraudring.core.model.AdjacencyListGraph;
import com.fraudring.core.model.GraphDirectionality;
import com.fraudring.core.model.ProjectionMode;
import com.fraudring.core.validation.ComponentPartitionValidator;
import com.fraudring.core.validation.ValidationReport;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;

import java.time.Instant;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Shared PostgreSQL 16 integration contract executed by both:
 * <ul>
 *   <li>{@link PersistenceFoundationIntegrationTest} (Docker Testcontainers {@code postgres:16-alpine})</li>
 *   <li>{@link EmbeddedPostgresPersistenceIntegrationTest} (real PostgreSQL 16 binary via Zonky Embedded Postgres)</li>
 * </ul>
 */
abstract class AbstractPersistenceFoundationIntegrationTest {

    @Autowired
    protected DatasetRepository datasetRepository;

    @Autowired
    protected GraphNodeRepository graphNodeRepository;

    @Autowired
    protected GraphEdgeRepository graphEdgeRepository;

    @Autowired
    protected ExperimentRepository experimentRepository;

    @Autowired
    protected BenchmarkRunRepository benchmarkRunRepository;

    @Autowired
    protected ComponentResultRepository componentResultRepository;

    @Autowired
    protected GraphMaterializationService graphMaterializationService;

    @Autowired
    protected JdbcTemplate jdbcTemplate;

    protected DatasetEntity createSignedTrustDataset(String slug) {
        DatasetEntity ds = new DatasetEntity();
        ds.setName("Bitcoin OTC Trust Sample (" + slug + ")");
        ds.setSlug(slug);
        ds.setOriginCategory(DatasetOriginCategory.PUBLIC_RESEARCH);
        ds.setGraphProfile(GraphProfile.TRUST_NETWORK);
        ds.setDirectionality(GraphDirectionality.DIRECTED);
        ds.setStatus(DatasetStatus.READY);
        ds.setOriginalSource("Stanford SNAP Bitcoin OTC");
        ds.setSourceUrl("https://snap.stanford.edu/data/soc-sign-bitcoin-otc.html");
        ds.setPublisher("Stanford SNAP (Kumar et al., IEEE ICDM 2016)");
        ds.setLicence("Academic / Research Use via Stanford SNAP");
        ds.setAttribution("Kumar et al., IEEE ICDM 2016");
        ds.setTransformationDescription(
                "Directed signed Bitcoin trader trust network; explicit UNDIRECTED_PROJECTION for WCC experiments.");
        ds.setNodeCount(5);
        ds.setEdgeCount(4);
        ds.setIsolatedNodeCount(1);
        return datasetRepository.saveAndFlush(ds);
    }

    protected GraphNodeEntity saveNode(DatasetEntity ds, int idx, String extId, String nodeType) {
        GraphNodeEntity node = new GraphNodeEntity();
        node.setDataset(ds);
        node.setNodeIndex(idx);
        node.setExternalId(extId);
        node.setNodeType(nodeType);
        return graphNodeRepository.saveAndFlush(node);
    }

    protected GraphEdgeEntity saveEdge(
            DatasetEntity ds,
            GraphNodeEntity src,
            GraphNodeEntity tgt,
            String relType,
            Short sign,
            Double weight
    ) {
        GraphEdgeEntity edge = new GraphEdgeEntity();
        edge.setDataset(ds);
        edge.setSourceNode(src);
        edge.setTargetNode(tgt);
        edge.setSourceNodeIndex(src.getNodeIndex());
        edge.setTargetNodeIndex(tgt.getNodeIndex());
        edge.setRelationshipType(relType);
        edge.setEdgeSign(sign);
        edge.setWeight(weight);
        return graphEdgeRepository.saveAndFlush(edge);
    }

    @Test
    void flywaySchemaAppliesOnRealPostgres16AndPersistsSignedTrustNetworkToGraphCore() {
        String pgVersion = jdbcTemplate.queryForObject("SELECT version()", String.class);
        assertNotNull(pgVersion);
        assertTrue(pgVersion.contains("PostgreSQL 16"), "Expected PostgreSQL 16, got: " + pgVersion);

        DatasetEntity ds = createSignedTrustDataset("snap-otc-integration-1");

        GraphNodeEntity n0 = saveNode(ds, 0, "BTC_OTC_6", "TRADER_IDENTITY");
        GraphNodeEntity n1 = saveNode(ds, 1, "BTC_OTC_2", "TRADER_IDENTITY");
        GraphNodeEntity n2 = saveNode(ds, 2, "BTC_OTC_5", "TRADER_IDENTITY");
        GraphNodeEntity n3 = saveNode(ds, 3, "BTC_OTC_99", "TRADER_IDENTITY");
        saveNode(ds, 4, "BTC_OTC_ISOLATED", "TRADER_IDENTITY");

        saveEdge(ds, n0, n1, "TRUST_RATING", (short) 1, 4.0);
        saveEdge(ds, n1, n0, "TRUST_RATING", (short) 1, 6.0); // reciprocal
        saveEdge(ds, n0, n2, "DISTRUST_RATING", (short) -1, -8.0);
        saveEdge(ds, n2, n3, "TRUST_RATING", (short) 1, 2.0);

        GraphMaterializationService.MaterializedGraph mat = graphMaterializationService.loadGraph(ds.getId());
        AdjacencyListGraph graph = mat.graph();

        assertEquals(GraphDirectionality.DIRECTED, graph.directionality());
        assertEquals(ProjectionMode.UNDIRECTED_PROJECTION, graph.projectionMode());
        assertEquals(5, graph.vertexCount());
        assertEquals(4, graph.rawEdgeCount());
        assertEquals(3, graph.undirectedEdgeCount());
        assertEquals(1, graph.duplicateOrCollapsedEdgeCount());
        assertEquals(1, graph.isolatedVertexCount());
        assertEquals((byte) -1, graph.originalEdges().get(2).edgeSign());
        assertTrue(mat.dbLoadTimeNs() >= 0);
        assertTrue(mat.graphBuildTimeNs() >= 0);

        // Execute all 4 pure graph-core algorithms with zero DB queries during traversal
        Map<AlgorithmType, AlgorithmResult> results = new EnumMap<>(AlgorithmType.class);
        results.put(AlgorithmType.DFS, new IterativeDfs().execute(graph));
        results.put(AlgorithmType.BFS, new IterativeBfs().execute(graph));
        results.put(AlgorithmType.DSU, new DisjointSetUnion().execute(graph));
        results.put(AlgorithmType.BASELINE, new RepeatedReachabilityBaseline().execute(graph));

        ValidationReport validation = ComponentPartitionValidator.validateAllEquivalent(graph, results);
        assertTrue(validation.valid(), () -> "Validation violations: " + validation.violations());
        assertArrayEquals(new int[]{4, 1}, results.get(AlgorithmType.DFS).partition().sortedComponentSizesDescending());

        // Persist Experiment, BenchmarkRun, and ComponentResult
        ExperimentEntity exp = new ExperimentEntity();
        exp.setDataset(ds);
        exp.setDatasetSchemaVersion(ds.getSchemaVersion());
        exp.setExperimentType(ExperimentType.ALGORITHM_COMPARISON);
        exp.setStatus(ExperimentStatus.COMPLETED);
        exp.setProjectionMode(graph.projectionMode());
        exp.setConfiguration(Map.of("algorithms", List.of("DFS", "BFS", "DSU", "BASELINE")));
        exp.setEnvironmentMetadata(Map.of("postgresVersion", pgVersion, "javaVersion", System.getProperty("java.version")));
        exp.setDbLoadTimeNs(mat.dbLoadTimeNs());
        exp.setGraphBuildTimeNs(mat.graphBuildTimeNs());
        exp.setCorrectnessVerified(validation.valid());
        exp.setComponentCount(2);
        exp.setLargestComponentSize(4);
        exp.setIsolatedComponentCount(1);
        exp.setStartedAt(Instant.now());
        exp.setCompletedAt(Instant.now());
        exp = experimentRepository.saveAndFlush(exp);

        ExecutionMetrics dsuMetrics = results.get(AlgorithmType.DSU).metrics();
        BenchmarkRunEntity run = new BenchmarkRunEntity();
        run.setExperiment(exp);
        run.setAlgorithm("DSU");
        run.setRepetitionNumber(1);
        run.setWarmup(false);
        run.setVertexCount(dsuMetrics.vertexCount());
        run.setEdgeCount(dsuMetrics.undirectedEdgeCount());
        run.setComponentCount(dsuMetrics.componentCount());
        run.setExecutionTimeNs(dsuMetrics.executionTimeNs());
        run.setEstimatedStructureBytes(dsuMetrics.estimatedAuxiliaryBytes());
        run.setMemoryMeasurementMethod("THEORETICAL_STRUCTURAL_ESTIMATE");
        run.setDsuFindOps(dsuMetrics.dsuFindOps());
        run.setDsuUnionOps(dsuMetrics.dsuUnionOps());
        run.setDsuSuccessfulUnions(dsuMetrics.dsuSuccessfulUnions());
        run.setDsuRedundantUnions(dsuMetrics.dsuRedundantUnions());
        run.setCorrectnessPassed(true);
        benchmarkRunRepository.saveAndFlush(run);

        ComponentResultEntity comp = new ComponentResultEntity();
        comp.setExperiment(exp);
        comp.setDataset(ds);
        comp.setComponentRank(1);
        comp.setSize(4);
        comp.setInternalEdgeCount(3);
        comp.setDensity(0.5);
        comp.setRepresentativeNode(n0);
        comp.setSampleMemberIds(List.of("BTC_OTC_6", "BTC_OTC_2", "BTC_OTC_5", "BTC_OTC_99"));
        componentResultRepository.saveAndFlush(comp);

        assertEquals(1, benchmarkRunRepository.findByExperimentIdOrderByAlgorithmAscRepetitionNumberAsc(exp.getId()).size());
        assertEquals(1, componentResultRepository.findByExperimentIdOrderByComponentRankAsc(exp.getId()).size());
    }

    @Test
    void enforcesDatabaseUniquenessSelfLoopAndEdgeSignConstraints() {
        DatasetEntity ds = createSignedTrustDataset("constraint-check-ds");
        GraphNodeEntity n0 = saveNode(ds, 0, "NODE_A", "ACCOUNT");
        GraphNodeEntity n1 = saveNode(ds, 1, "NODE_B", "ACCOUNT");

        assertThrows(DataIntegrityViolationException.class, () -> saveNode(ds, 2, "NODE_A", "ACCOUNT"));
        assertThrows(DataIntegrityViolationException.class, () -> saveNode(ds, 0, "NODE_C", "ACCOUNT"));
        assertThrows(DataIntegrityViolationException.class, () ->
                saveEdge(ds, n0, n0, "TRANSFER", null, 10.0));
        assertThrows(DataIntegrityViolationException.class, () ->
                saveEdge(ds, n0, n1, "TRUST_RATING", (short) 9, 9.0));
    }

    @Test
    void blocksDatasetAndGraphMutationWhileExperimentIsRunningAndReleasesLockOnCompletion() {
        DatasetEntity ds = createSignedTrustDataset("immutability-guard-ds");
        GraphNodeEntity n0 = saveNode(ds, 0, "LOCK_A", "ACCOUNT");
        GraphNodeEntity n1 = saveNode(ds, 1, "LOCK_B", "ACCOUNT");
        saveEdge(ds, n0, n1, "TRANSFER", null, 50.0);

        ExperimentEntity runningExp = new ExperimentEntity();
        runningExp.setDataset(ds);
        runningExp.setDatasetSchemaVersion(1);
        runningExp.setExperimentType(ExperimentType.BENCHMARK_SUITE);
        runningExp.setStatus(ExperimentStatus.RUNNING);
        runningExp.setProjectionMode(ProjectionMode.UNDIRECTED_PROJECTION);
        runningExp.setConfiguration(Map.of("repetitions", 5));
        runningExp.setEnvironmentMetadata(Map.of("target", "POSTGRES_16_IT"));
        runningExp = experimentRepository.saveAndFlush(runningExp);

        Integer activeCount = jdbcTemplate.queryForObject(
                "SELECT active_experiment_count FROM datasets WHERE id = ?",
                Integer.class,
                ds.getId()
        );
        assertEquals(1, activeCount);

        assertThrows(DataIntegrityViolationException.class, () ->
                jdbcTemplate.update("UPDATE datasets SET name = 'Tampered Name' WHERE id = ?", ds.getId()));
        assertThrows(DataIntegrityViolationException.class, () ->
                jdbcTemplate.update("DELETE FROM datasets WHERE id = ?", ds.getId()));
        assertThrows(DataIntegrityViolationException.class, () ->
                jdbcTemplate.update(
                        "INSERT INTO graph_nodes (dataset_id, node_index, external_id, node_type) VALUES (?, 2, 'LOCK_C', 'ACCOUNT')",
                        ds.getId()));
        assertThrows(DataIntegrityViolationException.class, () ->
                jdbcTemplate.update("DELETE FROM graph_edges WHERE dataset_id = ?", ds.getId()));

        runningExp.setStatus(ExperimentStatus.COMPLETED);
        runningExp.setCompletedAt(Instant.now());
        experimentRepository.saveAndFlush(runningExp);

        Integer releasedCount = jdbcTemplate.queryForObject(
                "SELECT active_experiment_count FROM datasets WHERE id = ?",
                Integer.class,
                ds.getId()
        );
        assertEquals(0, releasedCount);

        int updated = jdbcTemplate.update("UPDATE datasets SET name = 'Updated After Lock Release' WHERE id = ?", ds.getId());
        assertEquals(1, updated);
    }
}
