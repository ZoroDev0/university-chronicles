package com.fraudring.api.graph.service;

import com.fraudring.api.common.ApiExceptions;
import com.fraudring.api.common.PagedApiResponse;
import com.fraudring.api.config.AppProperties;
import com.fraudring.api.dataset.model.DatasetEntity;
import com.fraudring.api.dataset.service.DatasetService;
import com.fraudring.api.experiment.model.ComponentResultEntity;
import com.fraudring.api.experiment.model.ExperimentEntity;
import com.fraudring.api.experiment.model.ExperimentStatus;
import com.fraudring.api.experiment.repository.ComponentResultRepository;
import com.fraudring.api.experiment.repository.ExperimentRepository;
import com.fraudring.api.graph.dto.GraphExplorerDtos;
import com.fraudring.api.graph.model.GraphNodeEntity;
import com.fraudring.api.graph.repository.GraphNodeRepository;
import com.fraudring.core.model.GraphDirectionality;
import com.fraudring.core.model.ProjectionMode;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

/**
 * Bounded Graph Explorer query service. Enforces strict server-side node, edge, depth,
 * and pagination caps so large 100k+ vertex datasets never overload browsers while
 * backend algorithms always operate on 100% of the graph.
 */
@Service
public class GraphExplorerService {

    private final DatasetService datasetService;
    private final GraphNodeRepository graphNodeRepository;
    private final ExperimentRepository experimentRepository;
    private final ComponentResultRepository componentResultRepository;
    private final JdbcTemplate jdbcTemplate;
    private final AppProperties appProperties;

    public GraphExplorerService(
            DatasetService datasetService,
            GraphNodeRepository graphNodeRepository,
            ExperimentRepository experimentRepository,
            ComponentResultRepository componentResultRepository,
            JdbcTemplate jdbcTemplate,
            AppProperties appProperties
    ) {
        this.datasetService = datasetService;
        this.graphNodeRepository = graphNodeRepository;
        this.experimentRepository = experimentRepository;
        this.componentResultRepository = componentResultRepository;
        this.jdbcTemplate = jdbcTemplate;
        this.appProperties = appProperties;
    }

    @Transactional(readOnly = true)
    public GraphExplorerDtos.GraphSummaryResponse getSummary(UUID datasetId) {
        DatasetEntity ds = datasetService.requireDataset(datasetId);
        Map<String, Object> degStats = jdbcTemplate.queryForMap(
                """
                SELECT COALESCE(AVG(degree), 0.0) AS avg_deg,
                       COALESCE(MAX(degree), 0) AS max_deg,
                       COALESCE(SUM(degree), 0) AS sum_deg
                  FROM graph_nodes
                 WHERE dataset_id = ?
                """,
                datasetId
        );
        double avgDeg = ((Number) degStats.get("avg_deg")).doubleValue();
        int maxDeg = ((Number) degStats.get("max_deg")).intValue();
        long uniqueUndirEdges = ((Number) degStats.get("sum_deg")).longValue() / 2L;
        int v = ds.getNodeCount();
        double density = v > 1 ? (2.0 * uniqueUndirEdges) / ((double) v * (v - 1.0)) : 0.0;

        List<String> relTypes = jdbcTemplate.queryForList(
                "SELECT DISTINCT relationship_type FROM graph_edges WHERE dataset_id = ? ORDER BY relationship_type ASC",
                String.class,
                datasetId
        );

        Optional<ExperimentEntity> latestExp = experimentRepository
                .findFirstByDatasetIdAndStatusAndComponentCountIsNotNullOrderByCompletedAtDesc(
                        datasetId, ExperimentStatus.COMPLETED);

        String projectionMode = ds.getDirectionality() == GraphDirectionality.DIRECTED
                ? ProjectionMode.UNDIRECTED_PROJECTION.name()
                : ProjectionMode.NATIVE_UNDIRECTED.name();

        return new GraphExplorerDtos.GraphSummaryResponse(
                datasetId,
                ds.getName(),
                ds.getGraphProfile().name(),
                ds.getDirectionality(),
                projectionMode,
                v,
                ds.getEdgeCount(),
                ds.getIsolatedNodeCount(),
                avgDeg,
                maxDeg,
                density,
                relTypes,
                latestExp.map(ExperimentEntity::getId).orElse(null),
                latestExp.map(ExperimentEntity::getComponentCount).orElse(null),
                latestExp.map(ExperimentEntity::getLargestComponentSize).orElse(null),
                DatasetService.EPISTEMIC_NOTICE
        );
    }

    @Transactional(readOnly = true)
    public PagedApiResponse<GraphExplorerDtos.GraphNodeDto> listNodes(
            UUID datasetId,
            String search,
            String nodeType,
            Boolean isolatedOnly,
            Integer minDegree,
            int page,
            int size,
            String requestId
    ) {
        datasetService.requireDataset(datasetId);
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 200));

        StringBuilder where = new StringBuilder(" WHERE n.dataset_id = ?");
        List<Object> params = new ArrayList<>();
        params.add(datasetId);

        if (search != null && !search.isBlank()) {
            where.append(" AND LOWER(n.external_id) LIKE ?");
            params.add("%" + search.trim().toLowerCase(Locale.ROOT) + "%");
        }
        if (nodeType != null && !nodeType.isBlank()) {
            where.append(" AND n.node_type = ?");
            params.add(nodeType.trim().toUpperCase(Locale.ROOT));
        }
        if (Boolean.TRUE.equals(isolatedOnly)) {
            where.append(" AND n.degree = 0");
        }
        if (minDegree != null && minDegree > 0) {
            where.append(" AND n.degree >= ?");
            params.add(minDegree);
        }

        Long totalObj = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM graph_nodes n" + where, Long.class, params.toArray());
        long total = totalObj != null ? totalObj : 0L;

        List<Object> pageParams = new ArrayList<>(params);
        pageParams.add(safeSize);
        pageParams.add((long) safePage * safeSize);

        UUID latestExpId = experimentRepository
                .findFirstByDatasetIdAndStatusAndComponentCountIsNotNullOrderByCompletedAtDesc(
                        datasetId, ExperimentStatus.COMPLETED)
                .map(ExperimentEntity::getId)
                .orElse(null);

        List<GraphExplorerDtos.GraphNodeDto> rows = jdbcTemplate.query(
                """
                SELECT n.id, n.node_index, n.external_id, n.node_type, n.degree, n.in_degree, n.out_degree, n.source_label
                  FROM graph_nodes n
                """ + where + " ORDER BY n.degree DESC, n.node_index ASC LIMIT ? OFFSET ?",
                (rs, rn) -> new GraphExplorerDtos.GraphNodeDto(
                        rs.getLong(1), rs.getInt(2), rs.getString(3), rs.getString(4),
                        rs.getInt(5), rs.getInt(6), rs.getInt(7), rs.getString(8), null),
                pageParams.toArray()
        );

        if (latestExpId != null && !rows.isEmpty()) {
            rows = attachComponentRanks(latestExpId, rows);
        }

        return PagedApiResponse.of(rows, safePage, safeSize, total, requestId);
    }

    @Transactional(readOnly = true)
    public PagedApiResponse<GraphExplorerDtos.GraphEdgeDto> listEdges(
            UUID datasetId,
            String relationshipType,
            String externalNodeId,
            boolean includeDuplicates,
            int page,
            int size,
            String requestId
    ) {
        datasetService.requireDataset(datasetId);
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 200));

        StringBuilder where = new StringBuilder(" WHERE e.dataset_id = ?");
        List<Object> params = new ArrayList<>();
        params.add(datasetId);

        if (relationshipType != null && !relationshipType.isBlank()) {
            where.append(" AND e.relationship_type = ?");
            params.add(relationshipType.trim());
        }
        if (!includeDuplicates) {
            where.append(" AND e.is_duplicate = FALSE");
        }
        if (externalNodeId != null && !externalNodeId.isBlank()) {
            GraphNodeEntity node = graphNodeRepository.findByDatasetIdAndExternalId(datasetId, externalNodeId.trim())
                    .orElseThrow(() -> new ApiExceptions.ResourceNotFoundException(
                            "Node '" + externalNodeId + "' not found in dataset " + datasetId));
            where.append(" AND (e.source_node_id = ? OR e.target_node_id = ?)");
            params.add(node.getId());
            params.add(node.getId());
        }

        Long totalObj = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM graph_edges e" + where, Long.class, params.toArray());
        long total = totalObj != null ? totalObj : 0L;

        List<Object> pageParams = new ArrayList<>(params);
        pageParams.add(safeSize);
        pageParams.add((long) safePage * safeSize);

        List<GraphExplorerDtos.GraphEdgeDto> rows = jdbcTemplate.query(
                """
                SELECT e.id, e.source_node_index, e.target_node_index,
                       sn.external_id, tn.external_id,
                       e.relationship_type, e.edge_sign, e.weight, e.event_step, e.is_duplicate
                  FROM graph_edges e
                  JOIN graph_nodes sn ON sn.id = e.source_node_id
                  JOIN graph_nodes tn ON tn.id = e.target_node_id
                """ + where + " ORDER BY e.id ASC LIMIT ? OFFSET ?",
                (rs, rn) -> {
                    Object signObj = rs.getObject(7);
                    Object weightObj = rs.getObject(8);
                    Object stepObj = rs.getObject(9);
                    return new GraphExplorerDtos.GraphEdgeDto(
                            rs.getLong(1), rs.getInt(2), rs.getInt(3),
                            rs.getString(4), rs.getString(5), rs.getString(6),
                            signObj != null ? ((Number) signObj).shortValue() : null,
                            weightObj != null ? ((Number) weightObj).doubleValue() : null,
                            stepObj != null ? ((Number) stepObj).longValue() : null,
                            rs.getBoolean(10)
                    );
                },
                pageParams.toArray()
        );

        return PagedApiResponse.of(rows, safePage, safeSize, total, requestId);
    }

    @Transactional(readOnly = true)
    public GraphExplorerDtos.SubgraphResponse getSubgraph(
            UUID datasetId,
            String mode,
            Integer componentRank,
            String relationshipType,
            boolean includeIsolated,
            Integer maxNodesParam,
            Integer maxEdgesParam
    ) {
        DatasetEntity ds = datasetService.requireDataset(datasetId);
        int maxNodes = clamp(maxNodesParam, appProperties.getExplorer().getDefaultMaxNodes(),
                1, appProperties.getExplorer().getHardMaxNodes());
        int maxEdges = clamp(maxEdgesParam, appProperties.getExplorer().getDefaultMaxEdges(),
                1, appProperties.getExplorer().getHardMaxEdges());
        String effectiveMode = (mode == null || mode.isBlank()) ? "TOP_COMPONENTS" : mode.trim().toUpperCase(Locale.ROOT);

        UUID latestExpId = experimentRepository
                .findFirstByDatasetIdAndStatusAndComponentCountIsNotNullOrderByCompletedAtDesc(
                        datasetId, ExperimentStatus.COMPLETED)
                .map(ExperimentEntity::getId)
                .orElse(null);

        List<GraphExplorerDtos.GraphNodeDto> nodes;
        Map<String, Object> meta = new LinkedHashMap<>();

        switch (effectiveMode) {
            case "ISOLATED" -> {
                nodes = jdbcTemplate.query(
                        """
                        SELECT id, node_index, external_id, node_type, degree, in_degree, out_degree, source_label
                          FROM graph_nodes
                         WHERE dataset_id = ? AND degree = 0
                         ORDER BY node_index ASC
                         LIMIT ?
                        """,
                        this::mapNodeRow, datasetId, maxNodes
                );
            }
            case "COMPONENT" -> {
                if (componentRank == null || componentRank < 1) {
                    throw new ApiExceptions.BadRequestException("componentRank >= 1 is required for mode=COMPONENT.");
                }
                if (latestExpId == null) {
                    throw new ApiExceptions.BadRequestException(
                            "No verified component experiment exists yet for dataset " + datasetId
                                    + ". Run an algorithm in Algorithm Laboratory first.");
                }
                ComponentResultEntity comp = componentResultRepository
                        .findByExperimentIdAndComponentRank(latestExpId, componentRank)
                        .orElseThrow(() -> new ApiExceptions.ResourceNotFoundException(
                                "Component rank " + componentRank + " not found for dataset " + datasetId));
                nodes = jdbcTemplate.query(
                        """
                        SELECT n.id, n.node_index, n.external_id, n.node_type, n.degree, n.in_degree, n.out_degree, n.source_label
                          FROM component_members cm
                          JOIN graph_nodes n ON n.id = cm.node_id
                         WHERE cm.component_id = ?
                         ORDER BY n.degree DESC, n.node_index ASC
                         LIMIT ?
                        """,
                        (rs, rn) -> new GraphExplorerDtos.GraphNodeDto(
                                rs.getLong(1), rs.getInt(2), rs.getString(3), rs.getString(4),
                                rs.getInt(5), rs.getInt(6), rs.getInt(7), rs.getString(8), componentRank),
                        comp.getId(), maxNodes
                );
                meta.put("componentRank", componentRank);
                meta.put("componentTotalSize", comp.getSize());
            }
            case "TOP_COMPONENTS", "SAMPLE" -> {
                if ("TOP_COMPONENTS".equals(effectiveMode) && latestExpId != null) {
                    nodes = jdbcTemplate.query(
                            """
                            SELECT n.id, n.node_index, n.external_id, n.node_type, n.degree, n.in_degree, n.out_degree,
                                   n.source_label, cr.component_rank
                              FROM component_results cr
                              JOIN component_members cm ON cm.component_id = cr.id
                              JOIN graph_nodes n ON n.id = cm.node_id
                             WHERE cr.experiment_id = ?
                               AND (? = TRUE OR n.degree > 0)
                             ORDER BY cr.component_rank ASC, n.degree DESC, n.node_index ASC
                             LIMIT ?
                            """,
                            (rs, rn) -> new GraphExplorerDtos.GraphNodeDto(
                                    rs.getLong(1), rs.getInt(2), rs.getString(3), rs.getString(4),
                                    rs.getInt(5), rs.getInt(6), rs.getInt(7), rs.getString(8), rs.getInt(9)),
                            latestExpId, includeIsolated, maxNodes
                    );
                } else {
                    nodes = jdbcTemplate.query(
                            """
                            SELECT id, node_index, external_id, node_type, degree, in_degree, out_degree, source_label
                              FROM graph_nodes
                             WHERE dataset_id = ?
                               AND (? = TRUE OR degree > 0)
                             ORDER BY degree DESC, node_index ASC
                             LIMIT ?
                            """,
                            this::mapNodeRow, datasetId, includeIsolated, maxNodes
                    );
                }
            }
            default -> throw new ApiExceptions.BadRequestException(
                    "Invalid subgraph mode '" + mode + "'. Allowed: TOP_COMPONENTS, COMPONENT, SAMPLE, ISOLATED.");
        }

        if (latestExpId != null && !nodes.isEmpty() && nodes.get(0).componentRank() == null) {
            nodes = attachComponentRanks(latestExpId, nodes);
        }

        List<GraphExplorerDtos.GraphEdgeDto> edges = fetchInducedEdges(datasetId, nodes, relationshipType, maxEdges);
        boolean truncated = ds.getNodeCount() > nodes.size() || ds.getEdgeCount() > edges.size();
        meta.put("maxNodesCap", maxNodes);
        meta.put("maxEdgesCap", maxEdges);

        return new GraphExplorerDtos.SubgraphResponse(
                datasetId,
                effectiveMode,
                ds.getDirectionality(),
                ds.getDirectionality() == GraphDirectionality.DIRECTED
                        ? ProjectionMode.UNDIRECTED_PROJECTION.name()
                        : ProjectionMode.NATIVE_UNDIRECTED.name(),
                ds.getNodeCount(),
                ds.getEdgeCount(),
                nodes.size(),
                edges.size(),
                truncated,
                nodes,
                edges,
                meta
        );
    }

    @Transactional(readOnly = true)
    public GraphExplorerDtos.SubgraphResponse getNeighborhood(
            UUID datasetId,
            String externalId,
            int depth,
            String relationshipType,
            Integer maxNodesParam
    ) {
        DatasetEntity ds = datasetService.requireDataset(datasetId);
        if (depth < 1 || depth > 3) {
            throw new ApiExceptions.BadRequestException("Neighborhood depth must be between 1 and 3.");
        }
        int maxNodes = clamp(maxNodesParam, 200, 1, 500);
        int maxEdges = Math.min(maxNodes * 4, appProperties.getExplorer().getHardMaxEdges());

        GraphNodeEntity seed = graphNodeRepository.findByDatasetIdAndExternalId(datasetId, externalId.trim())
                .orElseThrow(() -> new ApiExceptions.ResourceNotFoundException(
                        "Vertex '" + externalId + "' not found in dataset " + datasetId));

        // Bounded k-hop BFS expansion directly against indexed graph_edges (never loads full graph)
        LinkedHashSet<Long> visitedIds = new LinkedHashSet<>();
        visitedIds.add(seed.getId());
        List<Long> frontier = List.of(seed.getId());

        for (int hop = 0; hop < depth && !frontier.isEmpty() && visitedIds.size() < maxNodes; hop++) {
            Long[] frontierArr = frontier.toArray(new Long[0]);
            String sql = relationshipType != null && !relationshipType.isBlank()
                    ? """
                      SELECT source_node_id, target_node_id
                        FROM graph_edges
                       WHERE dataset_id = ?
                         AND relationship_type = ?
                         AND (source_node_id = ANY(?) OR target_node_id = ANY(?))
                       LIMIT ?
                      """
                    : """
                      SELECT source_node_id, target_node_id
                        FROM graph_edges
                       WHERE dataset_id = ?
                         AND (source_node_id = ANY(?) OR target_node_id = ANY(?))
                       LIMIT ?
                      """;
            Object[] args = relationshipType != null && !relationshipType.isBlank()
                    ? new Object[]{datasetId, relationshipType.trim(), frontierArr, frontierArr, maxEdges}
                    : new Object[]{datasetId, frontierArr, frontierArr, maxEdges};

            List<Long> nextFrontier = new ArrayList<>();
            jdbcTemplate.query(sql, rs -> {
                if (visitedIds.size() >= maxNodes) return;
                long s = rs.getLong(1);
                long t = rs.getLong(2);
                if (visitedIds.add(s)) nextFrontier.add(s);
                if (visitedIds.size() < maxNodes && visitedIds.add(t)) nextFrontier.add(t);
            }, args);
            frontier = nextFrontier;
        }

        Long[] nodeIdArr = visitedIds.toArray(new Long[0]);
        List<GraphExplorerDtos.GraphNodeDto> nodes = jdbcTemplate.query(
                """
                SELECT id, node_index, external_id, node_type, degree, in_degree, out_degree, source_label
                  FROM graph_nodes
                 WHERE id = ANY(?)
                 ORDER BY degree DESC, node_index ASC
                """,
                this::mapNodeRow, (Object) nodeIdArr
        );

        UUID latestExpId = experimentRepository
                .findFirstByDatasetIdAndStatusAndComponentCountIsNotNullOrderByCompletedAtDesc(
                        datasetId, ExperimentStatus.COMPLETED)
                .map(ExperimentEntity::getId)
                .orElse(null);
        if (latestExpId != null && !nodes.isEmpty()) {
            nodes = attachComponentRanks(latestExpId, nodes);
        }

        List<GraphExplorerDtos.GraphEdgeDto> edges = fetchInducedEdges(datasetId, nodes, relationshipType, maxEdges);
        boolean truncated = visitedIds.size() >= maxNodes || edges.size() >= maxEdges;

        return new GraphExplorerDtos.SubgraphResponse(
                datasetId,
                "NEIGHBORHOOD",
                ds.getDirectionality(),
                ds.getDirectionality() == GraphDirectionality.DIRECTED
                        ? ProjectionMode.UNDIRECTED_PROJECTION.name()
                        : ProjectionMode.NATIVE_UNDIRECTED.name(),
                ds.getNodeCount(),
                ds.getEdgeCount(),
                nodes.size(),
                edges.size(),
                truncated,
                nodes,
                edges,
                Map.of("centerExternalId", seed.getExternalId(), "depth", depth, "maxNodesCap", maxNodes)
        );
    }

    @Transactional(readOnly = true)
    public PagedApiResponse<GraphExplorerDtos.ComponentSummaryDto> listComponents(
            UUID datasetId,
            int minSize,
            int page,
            int size,
            String requestId
    ) {
        datasetService.requireDataset(datasetId);
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 200));

        ExperimentEntity latestExp = experimentRepository
                .findFirstByDatasetIdAndStatusAndComponentCountIsNotNullOrderByCompletedAtDesc(
                        datasetId, ExperimentStatus.COMPLETED)
                .orElse(null);
        if (latestExp == null) {
            return PagedApiResponse.of(List.of(), safePage, safeSize, 0, requestId);
        }

        Page<ComponentResultEntity> compPage = componentResultRepository
                .findByExperimentIdAndSizeGreaterThanEqualOrderByComponentRankAsc(
                        latestExp.getId(), Math.max(1, minSize), PageRequest.of(safePage, safeSize));

        List<GraphExplorerDtos.ComponentSummaryDto> content = compPage.getContent().stream()
                .map(c -> new GraphExplorerDtos.ComponentSummaryDto(
                        c.getId(),
                        latestExp.getId(),
                        c.getComponentRank(),
                        c.getSize(),
                        c.getInternalEdgeCount(),
                        c.getDensity(),
                        c.getRepresentativeNode().getExternalId(),
                        c.getSampleMemberIds()
                ))
                .toList();

        return PagedApiResponse.of(content, safePage, safeSize, compPage.getTotalElements(), requestId);
    }

    @Transactional(readOnly = true)
    public PagedApiResponse<GraphExplorerDtos.GraphNodeDto> listComponentMembers(
            UUID datasetId,
            int componentRank,
            int page,
            int size,
            String requestId
    ) {
        datasetService.requireDataset(datasetId);
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 200));

        ExperimentEntity latestExp = experimentRepository
                .findFirstByDatasetIdAndStatusAndComponentCountIsNotNullOrderByCompletedAtDesc(
                        datasetId, ExperimentStatus.COMPLETED)
                .orElseThrow(() -> new ApiExceptions.ResourceNotFoundException(
                        "No verified component experiment found for dataset " + datasetId));

        ComponentResultEntity comp = componentResultRepository
                .findByExperimentIdAndComponentRank(latestExp.getId(), componentRank)
                .orElseThrow(() -> new ApiExceptions.ResourceNotFoundException(
                        "Component rank " + componentRank + " not found for dataset " + datasetId));

        List<GraphExplorerDtos.GraphNodeDto> members = jdbcTemplate.query(
                """
                SELECT n.id, n.node_index, n.external_id, n.node_type, n.degree, n.in_degree, n.out_degree, n.source_label
                  FROM component_members cm
                  JOIN graph_nodes n ON n.id = cm.node_id
                 WHERE cm.component_id = ?
                 ORDER BY n.degree DESC, n.node_index ASC
                 LIMIT ? OFFSET ?
                """,
                (rs, rn) -> new GraphExplorerDtos.GraphNodeDto(
                        rs.getLong(1), rs.getInt(2), rs.getString(3), rs.getString(4),
                        rs.getInt(5), rs.getInt(6), rs.getInt(7), rs.getString(8), componentRank),
                comp.getId(), safeSize, (long) safePage * safeSize
        );
        return PagedApiResponse.of(members, safePage, safeSize, comp.getSize(), requestId);
    }

    private List<GraphExplorerDtos.GraphEdgeDto> fetchInducedEdges(
            UUID datasetId,
            List<GraphExplorerDtos.GraphNodeDto> nodes,
            String relationshipType,
            int maxEdges
    ) {
        if (nodes.isEmpty()) return List.of();
        Long[] nodeIds = nodes.stream().map(GraphExplorerDtos.GraphNodeDto::id).toArray(Long[]::new);
        Map<Long, String> idToExt = new HashMap<>();
        for (var n : nodes) idToExt.put(n.id(), n.externalId());

        String sql = relationshipType != null && !relationshipType.isBlank()
                ? """
                  SELECT id, source_node_id, target_node_id, source_node_index, target_node_index,
                         relationship_type, edge_sign, weight, event_step, is_duplicate
                    FROM graph_edges
                   WHERE dataset_id = ?
                     AND relationship_type = ?
                     AND source_node_id = ANY(?)
                     AND target_node_id = ANY(?)
                   ORDER BY id ASC
                   LIMIT ?
                  """
                : """
                  SELECT id, source_node_id, target_node_id, source_node_index, target_node_index,
                         relationship_type, edge_sign, weight, event_step, is_duplicate
                    FROM graph_edges
                   WHERE dataset_id = ?
                     AND source_node_id = ANY(?)
                     AND target_node_id = ANY(?)
                   ORDER BY id ASC
                   LIMIT ?
                  """;

        Object[] args = relationshipType != null && !relationshipType.isBlank()
                ? new Object[]{datasetId, relationshipType.trim(), nodeIds, nodeIds, maxEdges}
                : new Object[]{datasetId, nodeIds, nodeIds, maxEdges};

        return jdbcTemplate.query(sql, (rs, rn) -> {
            long sId = rs.getLong(2);
            long tId = rs.getLong(3);
            Object signObj = rs.getObject(7);
            Object weightObj = rs.getObject(8);
            Object stepObj = rs.getObject(9);
            return new GraphExplorerDtos.GraphEdgeDto(
                    rs.getLong(1),
                    rs.getInt(4),
                    rs.getInt(5),
                    idToExt.getOrDefault(sId, String.valueOf(rs.getInt(4))),
                    idToExt.getOrDefault(tId, String.valueOf(rs.getInt(5))),
                    rs.getString(6),
                    signObj != null ? ((Number) signObj).shortValue() : null,
                    weightObj != null ? ((Number) weightObj).doubleValue() : null,
                    stepObj != null ? ((Number) stepObj).longValue() : null,
                    rs.getBoolean(10)
            );
        }, args);
    }

    private List<GraphExplorerDtos.GraphNodeDto> attachComponentRanks(
            UUID experimentId,
            List<GraphExplorerDtos.GraphNodeDto> nodes
    ) {
        Long[] nodeIds = nodes.stream().map(GraphExplorerDtos.GraphNodeDto::id).toArray(Long[]::new);
        Map<Long, Integer> rankByNodeId = new HashMap<>();
        jdbcTemplate.query(
                """
                SELECT cm.node_id, cr.component_rank
                  FROM component_members cm
                  JOIN component_results cr ON cr.id = cm.component_id
                 WHERE cr.experiment_id = ? AND cm.node_id = ANY(?)
                """,
                rs -> {
                    rankByNodeId.put(rs.getLong(1), rs.getInt(2));
                },
                experimentId, nodeIds
        );
        return nodes.stream()
                .map(n -> new GraphExplorerDtos.GraphNodeDto(
                        n.id(), n.nodeIndex(), n.externalId(), n.nodeType(),
                        n.degree(), n.inDegree(), n.outDegree(), n.sourceLabel(),
                        rankByNodeId.get(n.id())))
                .toList();
    }

    private GraphExplorerDtos.GraphNodeDto mapNodeRow(java.sql.ResultSet rs, int rowNum) throws java.sql.SQLException {
        return new GraphExplorerDtos.GraphNodeDto(
                rs.getLong(1), rs.getInt(2), rs.getString(3), rs.getString(4),
                rs.getInt(5), rs.getInt(6), rs.getInt(7), rs.getString(8), null
        );
    }

    private static int clamp(Integer value, int defaultValue, int min, int max) {
        int v = value != null ? value : defaultValue;
        return Math.max(min, Math.min(max, v));
    }
}
