package com.fraudring.api.dataset.service;

import com.fraudring.api.common.ApiExceptions;
import com.fraudring.api.dataset.dto.DatasetDtos;
import com.fraudring.api.dataset.model.DatasetEntity;
import com.fraudring.api.dataset.model.DatasetOriginCategory;
import com.fraudring.api.dataset.model.DatasetStatus;
import com.fraudring.api.dataset.model.GraphProfile;
import com.fraudring.api.dataset.repository.DatasetRepository;
import com.fraudring.api.ingestion.service.DatasetIngestionService;
import com.fraudring.core.generator.DeterministicGraphGenerator;
import com.fraudring.core.generator.SyntheticGraphConfig;
import com.fraudring.core.model.AdjacencyListGraph;
import com.fraudring.core.model.GraphDirectionality;
import com.fraudring.core.model.ProjectionMode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

@Service
public class DatasetService {

    public static final String EPISTEMIC_NOTICE =
            "Connected accounts or transactions indicate structural graph connectivity only and never constitute proof of fraud or criminal activity.";

    private static final Logger log = LoggerFactory.getLogger(DatasetService.class);

    private final DatasetRepository datasetRepository;
    private final DatasetIngestionService ingestionService;
    private final JdbcTemplate jdbcTemplate;

    public DatasetService(
            DatasetRepository datasetRepository,
            DatasetIngestionService ingestionService,
            JdbcTemplate jdbcTemplate
    ) {
        this.datasetRepository = datasetRepository;
        this.ingestionService = ingestionService;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional(readOnly = true)
    public Page<DatasetDtos.DatasetSummaryResponse> listDatasets(
            DatasetOriginCategory originCategory,
            GraphProfile graphProfile,
            DatasetStatus status,
            String search,
            Pageable pageable
    ) {
        String pattern = (search != null && !search.isBlank())
                ? "%" + search.trim().toLowerCase(Locale.ROOT) + "%"
                : null;
        return datasetRepository.search(originCategory, graphProfile, status, pattern, pageable)
                .map(this::toSummary);
    }

    @Transactional(readOnly = true)
    public DatasetDtos.DatasetDetailResponse getDataset(UUID datasetId) {
        DatasetEntity ds = requireDataset(datasetId);
        return toDetail(ds);
    }

    @Transactional
    public DatasetDtos.DatasetDetailResponse updateDataset(UUID datasetId, DatasetDtos.UpdateDatasetRequest req) {
        DatasetEntity ds = requireDataset(datasetId);
        if (ds.getActiveExperimentCount() > 0) {
            throw new ApiExceptions.ConflictException(
                    "Dataset " + datasetId + " cannot be modified while an experiment is queued or running.");
        }
        if (req.name() != null && !req.name().isBlank()) ds.setName(req.name().trim());
        if (req.originalSource() != null && !req.originalSource().isBlank()) ds.setOriginalSource(req.originalSource().trim());
        if (req.sourceUrl() != null) ds.setSourceUrl(req.sourceUrl().trim());
        if (req.publisher() != null && !req.publisher().isBlank()) ds.setPublisher(req.publisher().trim());
        if (req.licence() != null && !req.licence().isBlank()) ds.setLicence(req.licence().trim());
        if (req.attribution() != null && !req.attribution().isBlank()) ds.setAttribution(req.attribution().trim());
        if (req.transformationDescription() != null && !req.transformationDescription().isBlank()) {
            ds.setTransformationDescription(req.transformationDescription().trim());
        }
        ds.setSchemaVersion(ds.getSchemaVersion() + 1);
        ds.setUpdatedAt(Instant.now());
        return toDetail(datasetRepository.saveAndFlush(ds));
    }

    @Transactional
    public void deleteDataset(UUID datasetId) {
        DatasetEntity ds = requireDataset(datasetId);
        if (ds.getActiveExperimentCount() > 0) {
            throw new ApiExceptions.ConflictException(
                    "Dataset " + datasetId + " cannot be deleted while an experiment is queued or running.");
        }
        datasetRepository.delete(ds);
        datasetRepository.flush();
    }

    @Transactional
    public DatasetDtos.DatasetDetailResponse generateSyntheticDataset(DatasetDtos.GenerateSyntheticDatasetRequest req) {
        SyntheticGraphConfig config = new SyntheticGraphConfig(
                req.name(),
                req.vertexCount(),
                req.targetEdgeCount(),
                req.seed(),
                req.topology(),
                req.clusterCount(),
                req.isolatedPercentage(),
                req.duplicateEdgePercentage(),
                req.relationshipTypeDistribution()
        );
        AdjacencyListGraph graph = DeterministicGraphGenerator.generate(config);

        String slug = slugify(req.name()) + "-s" + req.seed() + "-" + UUID.randomUUID().toString().substring(0, 6);
        DatasetEntity ds = new DatasetEntity();
        ds.setName(config.datasetName());
        ds.setSlug(slug);
        ds.setOriginCategory(DatasetOriginCategory.SYNTHETIC);
        ds.setGraphProfile(GraphProfile.SYNTHETIC_UNDIRECTED);
        ds.setDirectionality(GraphDirectionality.UNDIRECTED);
        ds.setStatus(DatasetStatus.READY);
        ds.setOriginalSource("Deterministic Synthetic Graph Generator (" + DeterministicGraphGenerator.GENERATOR_VERSION + ")");
        ds.setPublisher("Fraud-Ring Connectivity Investigation Platform");
        ds.setLicence("Internal Synthetic Test Dataset (100% Artificial Data)");
        ds.setAttribution("Generated deterministically via graph-core DeterministicGraphGenerator with seed=" + config.seed());
        ds.setFileFormat("GENERATED");
        ds.setOriginalRecordCount(graph.rawEdgeCount());
        ds.setImportedRecordCount(graph.originalEdges().size());
        ds.setNodeCount(graph.vertexCount());
        ds.setEdgeCount(graph.originalEdges().size());
        ds.setIsolatedNodeCount(graph.isolatedVertexCount());
        ds.setDuplicateCount(graph.duplicateOrCollapsedEdgeCount());
        ds.setInvalidRecordCount(graph.selfLoopRejectedCount());
        ds.setMissingValueCount(0);
        ds.setTransformationDescription(
                "100% synthetic deterministic undirected graph generated with topology=" + config.topology()
                        + ", seed=" + config.seed() + ", isolatedPct=" + config.isolatedPercentage()
                        + ", duplicatePct=" + config.duplicateEdgePercentage() + ".");
        ds.setGeneratorSeed(config.seed());
        ds.setGeneratorVersion(DeterministicGraphGenerator.GENERATOR_VERSION);
        Map<String, Object> genCfg = new LinkedHashMap<>();
        genCfg.put("topology", config.topology().name());
        genCfg.put("vertexCount", config.vertexCount());
        genCfg.put("targetEdgeCount", config.targetEdgeCount());
        genCfg.put("seed", config.seed());
        genCfg.put("clusterCount", config.clusterCount());
        genCfg.put("isolatedPercentage", config.isolatedPercentage());
        genCfg.put("duplicateEdgePercentage", config.duplicateEdgePercentage());
        genCfg.put("relationshipTypeDistribution", config.relationshipTypeDistribution());
        ds.setGeneratorConfig(genCfg);
        ds = datasetRepository.saveAndFlush(ds);

        ingestionService.persistGeneratedGraph(ds, graph);
        log.info("Generated synthetic dataset {} (slug={}, V={}, E={}, seed={})",
                ds.getId(), ds.getSlug(), ds.getNodeCount(), ds.getEdgeCount(), config.seed());
        return toDetail(ds);
    }

    @Transactional(readOnly = true)
    public DatasetDtos.DatasetStatisticsResponse getStatistics(UUID datasetId) {
        DatasetEntity ds = requireDataset(datasetId);
        Map<String, Object> degStats = jdbcTemplate.queryForMap(
                """
                SELECT COALESCE(MIN(degree), 0) AS min_deg,
                       COALESCE(AVG(degree), 0.0) AS avg_deg,
                       COALESCE(MAX(degree), 0) AS max_deg,
                       COALESCE(SUM(degree), 0) AS sum_deg
                  FROM graph_nodes
                 WHERE dataset_id = ?
                """,
                datasetId
        );
        int minDeg = ((Number) degStats.get("min_deg")).intValue();
        double avgDeg = ((Number) degStats.get("avg_deg")).doubleValue();
        int maxDeg = ((Number) degStats.get("max_deg")).intValue();
        long uniqueUndirectedEdges = ((Number) degStats.get("sum_deg")).longValue() / 2L;

        Map<String, Long> relCounts = new LinkedHashMap<>();
        jdbcTemplate.query(
                "SELECT relationship_type, COUNT(*) FROM graph_edges WHERE dataset_id = ? GROUP BY relationship_type ORDER BY COUNT(*) DESC",
                rs -> {
                    relCounts.put(rs.getString(1), rs.getLong(2));
                },
                datasetId
        );

        Map<String, Long> nodeTypeCounts = new LinkedHashMap<>();
        jdbcTemplate.query(
                "SELECT node_type, COUNT(*) FROM graph_nodes WHERE dataset_id = ? GROUP BY node_type ORDER BY COUNT(*) DESC",
                rs -> {
                    nodeTypeCounts.put(rs.getString(1), rs.getLong(2));
                },
                datasetId
        );

        Map<String, Object> signStats = jdbcTemplate.queryForMap(
                """
                SELECT COALESCE(SUM(CASE WHEN edge_sign > 0 THEN 1 ELSE 0 END), 0) AS pos_cnt,
                       COALESCE(SUM(CASE WHEN edge_sign < 0 THEN 1 ELSE 0 END), 0) AS neg_cnt,
                       COALESCE(SUM(CASE WHEN edge_sign IS NULL OR edge_sign = 0 THEN 1 ELSE 0 END), 0) AS unsig_cnt
                  FROM graph_edges
                 WHERE dataset_id = ?
                """,
                datasetId
        );

        int v = ds.getNodeCount();
        double density = v > 1 ? (2.0 * uniqueUndirectedEdges) / ((double) v * (v - 1.0)) : 0.0;
        double isoRatio = v > 0 ? (double) ds.getIsolatedNodeCount() / v : 0.0;

        return new DatasetDtos.DatasetStatisticsResponse(
                datasetId,
                v,
                ds.getEdgeCount(),
                ds.getIsolatedNodeCount(),
                isoRatio,
                minDeg,
                avgDeg,
                maxDeg,
                density,
                relCounts,
                nodeTypeCounts,
                ((Number) signStats.get("pos_cnt")).longValue(),
                ((Number) signStats.get("neg_cnt")).longValue(),
                ((Number) signStats.get("unsig_cnt")).longValue()
        );
    }

    @Transactional(readOnly = true)
    public DatasetDtos.GraphPreviewResponse previewGraph(UUID datasetId, int limit) {
        DatasetEntity ds = requireDataset(datasetId);
        int boundedLimit = Math.max(1, Math.min(limit, 200));

        List<DatasetDtos.GraphPreviewResponse.PreviewNode> nodes = jdbcTemplate.query(
                """
                SELECT node_index, external_id, node_type, degree, source_label
                  FROM graph_nodes
                 WHERE dataset_id = ?
                 ORDER BY degree DESC, node_index ASC
                 LIMIT ?
                """,
                (rs, rn) -> new DatasetDtos.GraphPreviewResponse.PreviewNode(
                        rs.getInt(1), rs.getString(2), rs.getString(3), rs.getInt(4), rs.getString(5)),
                datasetId, boundedLimit
        );

        Set<Integer> includedIndices = new HashSet<>();
        Map<Integer, String> idxToExt = new HashMap<>();
        for (var n : nodes) {
            includedIndices.add(n.nodeIndex());
            idxToExt.put(n.nodeIndex(), n.externalId());
        }

        List<DatasetDtos.GraphPreviewResponse.PreviewEdge> edges = new ArrayList<>();
        if (!includedIndices.isEmpty()) {
            Integer[] idxArr = includedIndices.toArray(new Integer[0]);
            edges = jdbcTemplate.query(
                    """
                    SELECT id, source_node_index, target_node_index, relationship_type, edge_sign, weight
                      FROM graph_edges
                     WHERE dataset_id = ?
                       AND source_node_index = ANY(?)
                       AND target_node_index = ANY(?)
                     ORDER BY id ASC
                     LIMIT ?
                    """,
                    (rs, rn) -> {
                        int s = rs.getInt(2);
                        int t = rs.getInt(3);
                        Object signObj = rs.getObject(5);
                        Object weightObj = rs.getObject(6);
                        return new DatasetDtos.GraphPreviewResponse.PreviewEdge(
                                rs.getLong(1),
                                s,
                                t,
                                idxToExt.getOrDefault(s, String.valueOf(s)),
                                idxToExt.getOrDefault(t, String.valueOf(t)),
                                rs.getString(4),
                                signObj != null ? ((Number) signObj).shortValue() : null,
                                weightObj != null ? ((Number) weightObj).doubleValue() : null
                        );
                    },
                    datasetId, idxArr, idxArr, boundedLimit * 2
            );
        }

        boolean truncated = ds.getNodeCount() > nodes.size() || ds.getEdgeCount() > edges.size();
        return new DatasetDtos.GraphPreviewResponse(datasetId, ds.getNodeCount(), ds.getEdgeCount(), truncated, nodes, edges);
    }

    public DatasetEntity requireDataset(UUID datasetId) {
        return datasetRepository.findById(datasetId)
                .orElseThrow(() -> new ApiExceptions.ResourceNotFoundException("Dataset not found: " + datasetId));
    }

    private DatasetDtos.DatasetSummaryResponse toSummary(DatasetEntity ds) {
        String proj = ds.getDirectionality() == GraphDirectionality.DIRECTED
                ? ProjectionMode.UNDIRECTED_PROJECTION.name()
                : ProjectionMode.NATIVE_UNDIRECTED.name();
        return new DatasetDtos.DatasetSummaryResponse(
                ds.getId(), ds.getName(), ds.getSlug(), ds.getOriginCategory(), ds.getGraphProfile(),
                ds.getDirectionality(), proj, ds.getStatus(), ds.getOriginalSource(), ds.getPublisher(),
                ds.getLicence(), ds.getNodeCount(), ds.getEdgeCount(), ds.getIsolatedNodeCount(),
                ds.getDuplicateCount(), ds.getInvalidRecordCount(), ds.getActiveExperimentCount(),
                ds.getImportDate(), ds.getCreatedAt()
        );
    }

    private DatasetDtos.DatasetDetailResponse toDetail(DatasetEntity ds) {
        String proj = ds.getDirectionality() == GraphDirectionality.DIRECTED
                ? ProjectionMode.UNDIRECTED_PROJECTION.name()
                : ProjectionMode.NATIVE_UNDIRECTED.name();
        return new DatasetDtos.DatasetDetailResponse(
                ds.getId(), ds.getName(), ds.getSlug(), ds.getOriginCategory(), ds.getGraphProfile(),
                ds.getDirectionality(), proj, ds.getStatus(), ds.getOriginalSource(), ds.getSourceUrl(),
                ds.getPublisher(), ds.getLicence(), ds.getAttribution(), ds.getDatasetVersion(),
                ds.getSchemaVersion(), ds.getDownloadDate(), ds.getImportDate(), ds.getOriginalFilename(),
                ds.getFileFormat(), ds.getFileChecksumSha256(), ds.getOriginalRecordCount(),
                ds.getImportedRecordCount(), ds.getNodeCount(), ds.getEdgeCount(), ds.getIsolatedNodeCount(),
                ds.getDuplicateCount(), ds.getInvalidRecordCount(), ds.getMissingValueCount(),
                ds.getTransformationDescription(), ds.getGeneratorSeed(), ds.getGeneratorVersion(),
                ds.getGeneratorConfig(), ds.getActiveExperimentCount(), ds.getCreatedAt(), ds.getUpdatedAt(),
                EPISTEMIC_NOTICE
        );
    }

    private static String slugify(String input) {
        String cleaned = input.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
        return cleaned.isEmpty() ? "synthetic" : cleaned.substring(0, Math.min(120, cleaned.length()));
    }
}
