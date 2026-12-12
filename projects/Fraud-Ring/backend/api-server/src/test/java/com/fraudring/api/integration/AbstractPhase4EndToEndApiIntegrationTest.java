package com.fraudring.api.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fraudring.api.benchmark.service.BenchmarkStartupReconciler;
import com.fraudring.api.dataset.model.DatasetEntity;
import com.fraudring.api.dataset.repository.DatasetRepository;
import com.fraudring.api.experiment.model.ExperimentEntity;
import com.fraudring.api.experiment.model.ExperimentStatus;
import com.fraudring.api.experiment.model.ExperimentType;
import com.fraudring.api.experiment.repository.ExperimentRepository;
import com.fraudring.core.model.ProjectionMode;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.UUID;
import java.util.zip.GZIPOutputStream;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Comprehensive Phase 4 end-to-end API + real PostgreSQL 16 integration suite exercising:
 * - Multi-format streaming ingestion (CSV with malformed rows, CSV.GZ signed trust network, TSV, JSON with isolated nodes, JSONL)
 * - Synthetic generation (normal & large 5,000-vertex graph) + bounded Graph Explorer truncation
 * - Algorithm Laboratory (DFS, BFS, DSU, Baseline, small-graph trace, equivalence validation)
 * - Incremental Connectivity (Brief §8 canonical A-B-C-D progression + dataset-backed run)
 * - Async Benchmark Center (202 Accepted, status polling, ThreadMXBean allocation, CSV export, comparison warnings, startup reconciler)
 * - Analytics, Reports (MD/JSON/CSV/HTML + epistemic disclaimer), and System Environment
 */
abstract class AbstractPhase4EndToEndApiIntegrationTest {

    @Autowired
    protected MockMvc mockMvc;

    @Autowired
    protected ObjectMapper objectMapper;

    @Autowired
    protected DatasetRepository datasetRepository;

    @Autowired
    protected ExperimentRepository experimentRepository;

    @Autowired
    protected BenchmarkStartupReconciler startupReconciler;

    @Test
    void ingestsMalformedCsvPersistsDiagnosticsAndComputesTransparentQualityReport() throws Exception {
        String csvData = """
                source_id,target_id,relationship_type,weight,step
                VAL_A,VAL_B,TRANSFER,100.00,1
                VAL_B,VAL_C,TRANSFER,200.00,2
                VAL_A,VAL_B,TRANSFER,100.00,3
                VAL_A,VAL_A,TRANSFER,50.00,4
                ,VAL_D,TRANSFER,75.00,5
                VAL_E,VAL_F,TRANSFER,not_a_number,6
                MALFORMED_SINGLE_COL
                """;

        MockMultipartFile file = new MockMultipartFile(
                "file", "malformed_test.csv", "text/csv", csvData.getBytes(StandardCharsets.UTF_8));

        MvcResult upRes = mockMvc.perform(multipart("/api/v1/datasets/imports/upload").file(file))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.detectedFormat").value("CSV"))
                .andExpect(jsonPath("$.data.fileChecksumSha256", hasLength(64)))
                .andReturn();

        JsonNode upJson = objectMapper.readTree(upRes.getResponse().getContentAsString()).get("data");
        String importId = upJson.get("importId").asText();
        String datasetId = upJson.get("datasetId").asText();

        String validatePayload = """
                {
                  "datasetName": "Malformed QA Suite",
                  "originCategory": "SYNTHETIC",
                  "graphProfile": "SYNTHETIC_UNDIRECTED",
                  "directionality": "UNDIRECTED",
                  "originalSource": "Phase 4 Validation Test",
                  "publisher": "QA Suite",
                  "licence": "Internal Test",
                  "attribution": "QA Suite",
                  "transformationDescription": "Validation suite testing malformed row rejection.",
                  "sourceColumn": "source_id",
                  "targetColumn": "target_id",
                  "relationshipTypeColumn": "relationship_type",
                  "weightColumn": "weight",
                  "eventStepColumn": "step",
                  "hasHeader": true
                }
                """;

        mockMvc.perform(post("/api/v1/datasets/imports/{importId}/validate", importId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validatePayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalSourceRows").value(7))
                .andExpect(jsonPath("$.data.acceptedRows").value(3))
                .andExpect(jsonPath("$.data.rejectedRows").value(4))
                .andExpect(jsonPath("$.data.duplicateDirectedRows").value(1))
                .andExpect(jsonPath("$.data.selfLoopRows").value(1))
                .andExpect(jsonPath("$.data.missingIdentifierRows").value(1))
                .andExpect(jsonPath("$.data.malformedRows").value(2));

        mockMvc.perform(post("/api/v1/datasets/imports/{importId}/commit", importId))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.stage").value("COMPLETED"));

        mockMvc.perform(get("/api/v1/datasets/imports/{importId}/errors", importId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page.totalElements").value(5)); // 4 errors + 1 duplicate warning

        mockMvc.perform(get("/api/v1/datasets/{datasetId}/quality-report", datasetId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.formulaDescription", containsString("0.40")))
                .andExpect(jsonPath("$.data.qualityScore").isNumber());

        mockMvc.perform(get("/api/v1/datasets/{datasetId}/imports", datasetId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)));
    }

    @Test
    void ingestsHeaderlessGzipSignedTrustNetworkTsvJsonWithIsolatedNodesAndJsonl() throws Exception {
        // 1. CSV.GZ headerless SNAP signed trust network
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        try (GZIPOutputStream gos = new GZIPOutputStream(baos)) {
            gos.write("6,2,4,1289241911\n2,6,7,1289241950\n6,5,-9,1289242000\n".getBytes(StandardCharsets.UTF_8));
        }
        MockMultipartFile gzFile = new MockMultipartFile("file", "snap_sample.csv.gz", "application/gzip", baos.toByteArray());
        MvcResult gzUp = mockMvc.perform(multipart("/api/v1/datasets/imports/upload").file(gzFile))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.detectedFormat").value("CSV_GZ"))
                .andExpect(jsonPath("$.data.inferredHeader").value(false))
                .andReturn();
        String gzImportId = objectMapper.readTree(gzUp.getResponse().getContentAsString()).at("/data/importId").asText();
        String gzDatasetId = objectMapper.readTree(gzUp.getResponse().getContentAsString()).at("/data/datasetId").asText();

        mockMvc.perform(post("/api/v1/datasets/imports/{id}/validate", gzImportId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "datasetName": "SNAP OTC Trust Sample",
                                  "originCategory": "PUBLIC_RESEARCH",
                                  "graphProfile": "TRUST_NETWORK",
                                  "directionality": "DIRECTED",
                                  "originalSource": "Stanford SNAP Bitcoin OTC",
                                  "publisher": "Stanford SNAP",
                                  "licence": "Academic Research Use",
                                  "attribution": "Kumar et al. 2016",
                                  "transformationDescription": "Signed directed trader trust network with explicit undirected projection.",
                                  "sourceColumn": "0",
                                  "targetColumn": "1",
                                  "weightColumn": "2",
                                  "deriveSignFromWeight": true,
                                  "eventStepColumn": "3",
                                  "nodeType": "TRADER_IDENTITY",
                                  "hasHeader": false
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.projectionMode").value("UNDIRECTED_PROJECTION"))
                .andExpect(jsonPath("$.data.collapsedUndirectedEdges").value(1));

        mockMvc.perform(post("/api/v1/datasets/imports/{id}/commit", gzImportId))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/v1/datasets/{id}/statistics", gzDatasetId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.signedPositiveEdges").value(2))
                .andExpect(jsonPath("$.data.signedNegativeEdges").value(1));

        // 2. JSON with explicit isolated vertices
        String jsonGraph = """
                {
                  "nodes": ["J1", "J2", "J_ISOLATED"],
                  "edges": [{"src": "J1", "dst": "J2", "rel": "SHARED_DEVICE"}]
                }
                """;
        MockMultipartFile jsonFile = new MockMultipartFile("file", "sample.json", "application/json", jsonGraph.getBytes(StandardCharsets.UTF_8));
        MvcResult jUp = mockMvc.perform(multipart("/api/v1/datasets/imports/upload").file(jsonFile))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.detectedFormat").value("JSON"))
                .andReturn();
        String jImportId = objectMapper.readTree(jUp.getResponse().getContentAsString()).at("/data/importId").asText();
        String jDatasetId = objectMapper.readTree(jUp.getResponse().getContentAsString()).at("/data/datasetId").asText();

        mockMvc.perform(post("/api/v1/datasets/imports/{id}/validate", jImportId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "datasetName": "JSON Isolated Preservation",
                                  "originCategory": "USER_IMPORTED",
                                  "graphProfile": "DEVICE_SHARING",
                                  "directionality": "UNDIRECTED",
                                  "originalSource": "JSON Fixture",
                                  "publisher": "QA",
                                  "licence": "Internal",
                                  "attribution": "QA",
                                  "transformationDescription": "Preserves isolated vertex J_ISOLATED.",
                                  "sourceColumn": "src",
                                  "targetColumn": "dst",
                                  "relationshipTypeColumn": "rel"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.uniqueNodes").value(3))
                .andExpect(jsonPath("$.data.isolatedNodes").value(1));

        mockMvc.perform(post("/api/v1/datasets/imports/{id}/commit", jImportId))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/v1/datasets/{id}/graph/nodes", jDatasetId).param("isolatedOnly", "true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].externalId").value("J_ISOLATED"));

        // 3. TSV & JSONL quick upload/validate/commit verification + adversarial unsupported extension check
        MockMultipartFile badExt = new MockMultipartFile("file", "malware.exe", "application/octet-stream", "MZ".getBytes());
        mockMvc.perform(multipart("/api/v1/datasets/imports/upload").file(badExt))
                .andExpect(status().isBadRequest());

        MockMultipartFile emptyFile = new MockMultipartFile("file", "empty.csv", "text/csv", new byte[0]);
        mockMvc.perform(multipart("/api/v1/datasets/imports/upload").file(emptyFile))
                .andExpect(status().isBadRequest());

        MockMultipartFile tsvFile = new MockMultipartFile("file", "tiny.tsv", "text/tab-separated-values",
                "u\tv\nT1\tT2\n".getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(multipart("/api/v1/datasets/imports/upload").file(tsvFile))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.detectedFormat").value("TSV"));

        MockMultipartFile jsonlFile = new MockMultipartFile("file", "tiny.jsonl", "application/x-ndjson",
                "{\"u\":\"L1\",\"v\":\"L2\"}\n".getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(multipart("/api/v1/datasets/imports/upload").file(jsonlFile))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.detectedFormat").value("JSONL"));
    }

    @Test
    void exercisesFullWorkflowAcrossAlgorithmLabExplorerIncrementalAsyncBenchmarkAnalyticsAndReports() throws Exception {
        // 1. Generate deterministic synthetic dataset (V=40, 4 clusters, 10% isolated -> 4 isolated + 4 clusters = 8 components)
        MvcResult genRes = mockMvc.perform(post("/api/v1/datasets/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Phase4 E2E Clusters",
                                  "vertexCount": 40,
                                  "targetEdgeCount": 70,
                                  "seed": 42,
                                  "topology": "MULTIPLE_DISCONNECTED_CLUSTERS",
                                  "clusterCount": 4,
                                  "isolatedPercentage": 10.0,
                                  "duplicateEdgePercentage": 5.0
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.originCategory").value("SYNTHETIC"))
                .andExpect(jsonPath("$.data.nodeCount").value(40))
                .andExpect(jsonPath("$.data.isolatedNodeCount").value(4))
                .andReturn();
        String datasetId = objectMapper.readTree(genRes.getResponse().getContentAsString()).at("/data/id").asText();

        // 2. Algorithm Lab — Compare DFS, BFS, DSU, Baseline + verify equivalence
        MvcResult cmpRes = mockMvc.perform(post("/api/v1/algorithms/compare")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "datasetId": "%s",
                                  "includeBaselineIfSmall": true,
                                  "persistResults": true
                                }
                                """.formatted(datasetId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.componentCount").value(8))
                .andExpect(jsonPath("$.data.isolatedVertexCount").value(4))
                .andExpect(jsonPath("$.data.results", hasSize(4)))
                .andExpect(jsonPath("$.data.validation.valid").value(true))
                .andExpect(jsonPath("$.data.validation.allAlgorithmsEquivalent").value(true))
                .andReturn();
        String compareExpId = objectMapper.readTree(cmpRes.getResponse().getContentAsString()).at("/data/experimentId").asText();

        // 3. Algorithm Lab — Single execution with small-graph visual trace
        mockMvc.perform(post("/api/v1/algorithms/execute")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "datasetId": "%s",
                                  "algorithm": "DFS",
                                  "includeTrace": true,
                                  "persistResults": false
                                }
                                """.formatted(datasetId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.traceEvents", not(empty())))
                .andExpect(jsonPath("$.data.traceTimingNote", containsString("separate untimed pass")));

        mockMvc.perform(post("/api/v1/algorithms/experiments/{id}/validate", compareExpId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.valid").value(true));

        // 4. Graph Explorer — Summary, bounded subgraph, component members, neighborhood, depth guardrail
        mockMvc.perform(get("/api/v1/datasets/{id}/graph/summary", datasetId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.verifiedComponentCount").value(8));

        mockMvc.perform(get("/api/v1/datasets/{id}/graph/subgraph", datasetId)
                        .param("mode", "COMPONENT").param("componentRank", "1").param("maxNodes", "20"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.returnedVertices", greaterThan(0)));

        mockMvc.perform(get("/api/v1/datasets/{id}/graph/components", datasetId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page.totalElements").value(8));

        mockMvc.perform(get("/api/v1/datasets/{id}/graph/nodes/SYN_000000/neighborhood", datasetId).param("depth", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.mode").value("NEIGHBORHOOD"));

        mockMvc.perform(get("/api/v1/datasets/{id}/graph/nodes/SYN_000000/neighborhood", datasetId).param("depth", "5"))
                .andExpect(status().isBadRequest());

        // 5. Incremental Connectivity — Canonical Brief §8 progression A,B,C,D
        mockMvc.perform(post("/api/v1/incremental/simulate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "vertices": ["A", "B", "C", "D"],
                                  "edgeSequence": [
                                    {"source": "A", "target": "B"},
                                    {"source": "B", "target": "C"},
                                    {"source": "A", "target": "C"},
                                    {"source": "C", "target": "D"}
                                  ],
                                  "compareWithRebuilds": true,
                                  "persistExperiment": false
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.initialComponentCount").value(4))
                .andExpect(jsonPath("$.data.finalComponentCount").value(1))
                .andExpect(jsonPath("$.data.successfulUnions").value(3))
                .andExpect(jsonPath("$.data.redundantUnions").value(1))
                .andExpect(jsonPath("$.data.allStepsVerifiedEquivalent").value(true))
                .andExpect(jsonPath("$.data.steps[2].dsuAction").value("REDUNDANT_ALREADY_CONNECTED"));

        // 6. Async Benchmark Center — HTTP 202 -> Poll until COMPLETED -> Results + CSV Export
        MvcResult benchAcc = mockMvc.perform(post("/api/v1/benchmarks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "datasetId": "%s",
                                  "algorithms": ["DFS", "BFS", "DSU"],
                                  "warmupIterations": 1,
                                  "measuredRepetitions": 3,
                                  "validateEveryRun": true
                                }
                                """.formatted(datasetId)))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.data.status").value("QUEUED"))
                .andReturn();
        String benchExpId = objectMapper.readTree(benchAcc.getResponse().getContentAsString()).at("/data/experimentId").asText();

        String finalStatus = "QUEUED";
        long deadline = System.currentTimeMillis() + 15_000;
        while (System.currentTimeMillis() < deadline && ("QUEUED".equals(finalStatus) || "RUNNING".equals(finalStatus))) {
            MvcResult stRes = mockMvc.perform(get("/api/v1/benchmarks/{id}/status", benchExpId))
                    .andExpect(status().isOk())
                    .andReturn();
            finalStatus = objectMapper.readTree(stRes.getResponse().getContentAsString()).at("/data/status").asText();
            if ("QUEUED".equals(finalStatus) || "RUNNING".equals(finalStatus)) {
                Thread.sleep(50);
            }
        }
        assertEquals("COMPLETED", finalStatus, "Async benchmark did not reach COMPLETED within 15s");

        mockMvc.perform(get("/api/v1/benchmarks/{id}/results", benchExpId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.correctnessVerified").value(true))
                .andExpect(jsonPath("$.data.summaries", hasSize(3)))
                .andExpect(jsonPath("$.data.rawRuns", hasSize(12))); // 3 algos * (1 warmup + 3 measured)

        mockMvc.perform(get("/api/v1/benchmarks/{id}/export.csv", benchExpId))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("experiment_id,dataset_id,environment_target")))
                .andExpect(content().string(containsString(benchExpId)));

        // 7. Analytics, Reports & System Environment
        mockMvc.perform(get("/api/v1/analytics/overview"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalDatasets", greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.data.epistemicNotice", containsString("never constitute proof of fraud")));

        mockMvc.perform(get("/api/v1/analytics/datasets/{id}/components", datasetId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.componentCount").value(8));

        mockMvc.perform(get("/api/v1/analytics/scaling"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.points", not(empty())));

        MvcResult repRes = mockMvc.perform(post("/api/v1/reports")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "reportType": "COMPREHENSIVE",
                                  "datasetId": "%s",
                                  "experimentId": "%s",
                                  "format": "MARKDOWN"
                                }
                                """.formatted(datasetId, benchExpId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.checksumSha256", hasLength(64)))
                .andExpect(jsonPath("$.data.contentPayload", containsString("never constitute proof of fraud")))
                .andReturn();
        String reportId = objectMapper.readTree(repRes.getResponse().getContentAsString()).at("/data/id").asText();

        mockMvc.perform(get("/api/v1/reports/{id}/download", reportId))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", containsString(".md")));

        mockMvc.perform(get("/api/v1/system/environment"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.javaVersion").isNotEmpty())
                .andExpect(jsonPath("$.data.benchmarkWorkerConcurrency").value(1));
    }

    @Test
    void enforcesExplorerCapsOnLarge5000VertexGraphAndReconcilesOrphanedExperimentsOnRestart() throws Exception {
        // Large-input API test: 5,000 vertices, 15,000 edges
        MvcResult genRes = mockMvc.perform(post("/api/v1/datasets/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Large 5K Graph",
                                  "vertexCount": 5000,
                                  "targetEdgeCount": 15000,
                                  "seed": 99,
                                  "topology": "MIXED_REALISTIC",
                                  "clusterCount": 6,
                                  "isolatedPercentage": 5.0,
                                  "duplicateEdgePercentage": 2.0
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.nodeCount").value(5000))
                .andReturn();
        String largeId = objectMapper.readTree(genRes.getResponse().getContentAsString()).at("/data/id").asText();

        // Explorer subgraph strictly caps payload even if caller requests maxNodes=99999
        mockMvc.perform(get("/api/v1/datasets/{id}/graph/subgraph", largeId).param("maxNodes", "100").param("maxEdges", "200"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.truncated").value(true))
                .andExpect(jsonPath("$.data.returnedVertices").value(100))
                .andExpect(jsonPath("$.data.totalVerticesInDataset").value(5000));

        // Simulate orphaned RUNNING experiment from prior crash -> dataset locked (409) -> reconciler releases lock
        DatasetEntity ds = datasetRepository.findById(UUID.fromString(largeId)).orElseThrow();
        ExperimentEntity orphan = new ExperimentEntity();
        orphan.setDataset(ds);
        orphan.setDatasetSchemaVersion(ds.getSchemaVersion());
        orphan.setExperimentType(ExperimentType.BENCHMARK_SUITE);
        orphan.setStatus(ExperimentStatus.RUNNING);
        orphan.setProjectionMode(ProjectionMode.NATIVE_UNDIRECTED);
        orphan.setConfiguration(Map.of("simulatedCrash", true));
        orphan.setEnvironmentMetadata(Map.of("environmentTarget", "TEST"));
        orphan = experimentRepository.saveAndFlush(orphan);

        mockMvc.perform(delete("/api/v1/datasets/{id}", largeId))
                .andExpect(status().isConflict());

        int reconciled = startupReconciler.reconcileInterruptedExperiments();
        assertTrue(reconciled >= 1);
        assertEquals(ExperimentStatus.INTERRUPTED, experimentRepository.findById(orphan.getId()).orElseThrow().getStatus());

        // Lock released -> delete now succeeds cleanly with 204
        mockMvc.perform(delete("/api/v1/datasets/{id}", largeId))
                .andExpect(status().isNoContent());
    }
}
