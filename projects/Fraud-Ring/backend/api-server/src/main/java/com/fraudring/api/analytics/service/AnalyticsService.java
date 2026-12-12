package com.fraudring.api.analytics.service;

import com.fraudring.api.dataset.model.DatasetEntity;
import com.fraudring.api.dataset.service.DatasetService;
import com.fraudring.api.experiment.model.ExperimentEntity;
import com.fraudring.api.experiment.model.ExperimentStatus;
import com.fraudring.api.experiment.model.ExperimentType;
import com.fraudring.api.experiment.repository.ExperimentRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

/**
 * Computes dashboard overview, component-size distributions, degree & density analytics,
 * algorithm scaling curves, and incremental summaries strictly from persisted PostgreSQL records.
 */
@Service
public class AnalyticsService {

    private final DatasetService datasetService;
    private final ExperimentRepository experimentRepository;
    private final JdbcTemplate jdbcTemplate;

    public AnalyticsService(
            DatasetService datasetService,
            ExperimentRepository experimentRepository,
            JdbcTemplate jdbcTemplate
    ) {
        this.datasetService = datasetService;
        this.experimentRepository = experimentRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getOverview() {
        Map<String, Object> dsAgg = jdbcTemplate.queryForMap(
                """
                SELECT COUNT(*) AS total_datasets,
                       COALESCE(SUM(node_count), 0) AS total_vertices,
                       COALESCE(SUM(edge_count), 0) AS total_edges,
                       COALESCE(SUM(isolated_node_count), 0) AS total_isolated
                  FROM datasets
                 WHERE status = 'READY'
                """
        );

        Map<String, Object> compAgg = jdbcTemplate.queryForMap(
                """
                WITH latest_per_ds AS (
                    SELECT DISTINCT ON (dataset_id) id, component_count, largest_component_size
                      FROM experiments
                     WHERE status = 'COMPLETED' AND component_count IS NOT NULL
                     ORDER BY dataset_id, completed_at DESC
                )
                SELECT COALESCE(SUM(component_count), 0) AS verified_components,
                       COALESCE(MAX(largest_component_size), 0) AS largest_component
                  FROM latest_per_ds
                """
        );

        Optional<ExperimentEntity> latestExp = experimentRepository.findFirstByOrderByCreatedAtDesc();
        Optional<ExperimentEntity> latestBench = experimentRepository
                .findFirstByExperimentTypeOrderByCreatedAtDesc(ExperimentType.BENCHMARK_SUITE);

        List<Map<String, Object>> recentActivity = jdbcTemplate.queryForList(
                """
                SELECT e.id AS experiment_id, e.experiment_type, e.status, e.component_count,
                       e.correctness_verified, e.created_at, d.id AS dataset_id, d.name AS dataset_name
                  FROM experiments e
                  JOIN datasets d ON d.id = e.dataset_id
                 ORDER BY e.created_at DESC
                 LIMIT 10
                """
        );

        Map<String, Object> overview = new LinkedHashMap<>();
        overview.put("totalDatasets", ((Number) dsAgg.get("total_datasets")).longValue());
        overview.put("totalVertices", ((Number) dsAgg.get("total_vertices")).longValue());
        overview.put("totalEdges", ((Number) dsAgg.get("total_edges")).longValue());
        overview.put("totalIsolatedVertices", ((Number) dsAgg.get("total_isolated")).longValue());
        overview.put("totalVerifiedComponents", ((Number) compAgg.get("verified_components")).longValue());
        overview.put("largestComponentSize", ((Number) compAgg.get("largest_component")).longValue());
        overview.put("latestExperiment", latestExp.map(e -> Map.<String, Object>of(
                "id", e.getId(),
                "datasetId", e.getDataset().getId(),
                "experimentType", e.getExperimentType().name(),
                "status", e.getStatus().name(),
                "createdAt", e.getCreatedAt()
        )).orElse(null));
        overview.put("latestBenchmarkStatus", latestBench.map(e -> Map.<String, Object>of(
                "id", e.getId(),
                "datasetId", e.getDataset().getId(),
                "status", e.getStatus().name(),
                "completedAt", e.getCompletedAt() != null ? e.getCompletedAt().toString() : ""
        )).orElse(null));
        overview.put("recentActivity", recentActivity);
        overview.put("epistemicNotice", DatasetService.EPISTEMIC_NOTICE);
        return overview;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getDatasetComponentAnalytics(UUID datasetId) {
        DatasetEntity ds = datasetService.requireDataset(datasetId);
        var stats = datasetService.getStatistics(datasetId);

        Optional<ExperimentEntity> latestExp = experimentRepository
                .findFirstByDatasetIdAndStatusAndComponentCountIsNotNullOrderByCompletedAtDesc(
                        datasetId, ExperimentStatus.COMPLETED);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("datasetId", datasetId);
        out.put("datasetName", ds.getName());
        out.put("originCategory", ds.getOriginCategory().name());
        out.put("graphProfile", ds.getGraphProfile().name());
        out.put("directionality", ds.getDirectionality().name());
        out.put("vertexCount", stats.vertexCount());
        out.put("edgeCount", stats.edgeCount());
        out.put("isolatedNodeCount", stats.isolatedNodeCount());
        out.put("isolatedNodeRatio", stats.isolatedNodeRatio());
        out.put("minDegree", stats.minDegree());
        out.put("avgDegree", stats.avgDegree());
        out.put("maxDegree", stats.maxDegree());
        out.put("undirectedDensity", stats.undirectedDensity());

        if (latestExp.isPresent()) {
            ExperimentEntity exp = latestExp.get();
            List<Map<String, Object>> buckets = jdbcTemplate.queryForList(
                    """
                    SELECT CASE
                             WHEN size = 1 THEN '1 (Isolated)'
                             WHEN size BETWEEN 2 AND 5 THEN '2-5'
                             WHEN size BETWEEN 6 AND 20 THEN '6-20'
                             WHEN size BETWEEN 21 AND 100 THEN '21-100'
                             WHEN size BETWEEN 101 AND 1000 THEN '101-1,000'
                             ELSE '1,001+'
                           END AS bucket,
                           COUNT(*) AS component_count,
                           SUM(size) AS vertex_sum
                      FROM component_results
                     WHERE experiment_id = ?
                     GROUP BY 1
                     ORDER BY MIN(size) ASC
                    """,
                    exp.getId()
            );

            List<Map<String, Object>> topComponents = jdbcTemplate.queryForList(
                    """
                    SELECT cr.component_rank, cr.size, cr.internal_edge_count, cr.density, n.external_id AS representative
                      FROM component_results cr
                      JOIN graph_nodes n ON n.id = cr.representative_node_id
                     WHERE cr.experiment_id = ?
                     ORDER BY cr.component_rank ASC
                     LIMIT 10
                    """,
                    exp.getId()
            );

            int largest = exp.getLargestComponentSize() != null ? exp.getLargestComponentSize() : 0;
            double largestShare = stats.vertexCount() > 0 ? (double) largest / stats.vertexCount() : 0.0;

            out.put("latestVerifiedExperimentId", exp.getId());
            out.put("projectionMode", exp.getProjectionMode().name());
            out.put("componentCount", exp.getComponentCount());
            out.put("largestComponentSize", largest);
            out.put("largestComponentShare", largestShare);
            out.put("sizeDistributionBuckets", buckets);
            out.put("topComponents", topComponents);
        } else {
            out.put("latestVerifiedExperimentId", null);
            out.put("componentCount", null);
            out.put("largestComponentSize", null);
            out.put("largestComponentShare", null);
            out.put("sizeDistributionBuckets", List.of());
            out.put("topComponents", List.of());
        }
        out.put("epistemicNotice", DatasetService.EPISTEMIC_NOTICE);
        return out;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getScalingAnalytics(String environmentTarget) {
        String filter = (environmentTarget != null && !environmentTarget.isBlank()) ? environmentTarget.trim() : null;
        String baseSql = """
                SELECT e.id AS experiment_id,
                       d.id AS dataset_id,
                       d.name AS dataset_name,
                       d.graph_profile,
                       e.projection_mode,
                       e.environment_metadata->>'environmentTarget' AS environment_target,
                       br.algorithm,
                       br.vertex_count,
                       br.edge_count,
                       br.component_count,
                       COUNT(*) AS measured_runs,
                       PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY br.execution_time_ns) AS median_time_ns,
                       MIN(br.execution_time_ns) AS min_time_ns,
                       MAX(br.execution_time_ns) AS max_time_ns,
                       PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY br.allocated_bytes) AS median_allocated_bytes,
                       MAX(br.estimated_structure_bytes) AS estimated_structure_bytes
                  FROM benchmark_runs br
                  JOIN experiments e ON e.id = br.experiment_id
                  JOIN datasets d ON d.id = e.dataset_id
                 WHERE br.is_warmup = FALSE
                   AND e.status = 'COMPLETED'
                   AND br.algorithm IN ('DFS', 'BFS', 'DSU', 'BASELINE')
                """;
        String groupOrder = """
                 GROUP BY e.id, d.id, d.name, d.graph_profile, e.projection_mode,
                          e.environment_metadata->>'environmentTarget', br.algorithm,
                          br.vertex_count, br.edge_count, br.component_count
                 ORDER BY br.vertex_count ASC, br.algorithm ASC
                """;
        List<Map<String, Object>> points = filter == null
                ? jdbcTemplate.queryForList(baseSql + groupOrder)
                : jdbcTemplate.queryForList(baseSql + " AND e.environment_metadata->>'environmentTarget' = ? " + groupOrder, filter);
        return Map.of(
                "environmentFilter", filter != null ? filter : "ALL",
                "points", points,
                "epistemicNotice", DatasetService.EPISTEMIC_NOTICE
        );
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getIncrementalAnalytics() {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                """
                SELECT e.id AS experiment_id,
                       d.name AS dataset_name,
                       br.algorithm,
                       br.vertex_count,
                       br.edge_count,
                       br.component_count,
                       br.execution_time_ns,
                       br.dsu_successful_unions,
                       br.dsu_redundant_unions,
                       br.correctness_passed,
                       e.created_at
                  FROM benchmark_runs br
                  JOIN experiments e ON e.id = br.experiment_id
                  JOIN datasets d ON d.id = e.dataset_id
                 WHERE e.experiment_type = 'INCREMENTAL_STUDY'
                   AND e.status = 'COMPLETED'
                 ORDER BY e.created_at DESC, br.algorithm ASC
                 LIMIT 100
                """
        );
        return Map.of(
                "runs", rows,
                "epistemicNotice", DatasetService.EPISTEMIC_NOTICE
        );
    }
}
