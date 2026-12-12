package com.fraudring.api.graph.service;

import com.fraudring.api.dataset.model.DatasetEntity;
import com.fraudring.api.dataset.repository.DatasetRepository;
import com.fraudring.core.model.AdjacencyListGraph;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/**
 * Materializes a persisted PostgreSQL dataset into an in-memory {@link AdjacencyListGraph}
 * with strictly separated {@code dbLoadTimeNs} and {@code graphBuildTimeNs}, guaranteeing
 * zero database queries occur once algorithm execution begins.
 */
@Service
public class GraphMaterializationService {

    private final DatasetRepository datasetRepository;
    private final JdbcTemplate jdbcTemplate;

    public GraphMaterializationService(DatasetRepository datasetRepository, JdbcTemplate jdbcTemplate) {
        this.datasetRepository = datasetRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    public record MaterializedGraph(
            DatasetEntity dataset,
            AdjacencyListGraph graph,
            long dbLoadTimeNs,
            long graphBuildTimeNs
    ) {
    }

    private record NodeRow(int nodeIndex, String externalId) {
    }

    private record EdgeRow(
            int sourceIndex,
            int targetIndex,
            String relationshipType,
            Byte edgeSign,
            Double weight,
            Long eventStep
    ) {
    }

    @Transactional(readOnly = true)
    public MaterializedGraph loadGraph(UUID datasetId) {
        long dbStart = System.nanoTime();
        DatasetEntity dataset = datasetRepository.findById(datasetId)
                .orElseThrow(() -> new IllegalArgumentException("Dataset not found: " + datasetId));

        List<NodeRow> nodes = jdbcTemplate.query(
                "SELECT node_index, external_id FROM graph_nodes WHERE dataset_id = ? ORDER BY node_index ASC",
                (rs, rowNum) -> new NodeRow(rs.getInt(1), rs.getString(2)),
                datasetId
        );

        List<EdgeRow> edges = jdbcTemplate.query(
                """
                SELECT source_node_index, target_node_index, relationship_type, edge_sign, weight, event_step
                  FROM graph_edges
                 WHERE dataset_id = ?
                 ORDER BY id ASC
                """,
                (rs, rowNum) -> {
                    Object signObj = rs.getObject(4);
                    Byte sign = signObj != null ? ((Number) signObj).byteValue() : null;
                    Object weightObj = rs.getObject(5);
                    Double weight = weightObj != null ? ((Number) weightObj).doubleValue() : null;
                    Object stepObj = rs.getObject(6);
                    Long step = stepObj != null ? ((Number) stepObj).longValue() : null;
                    return new EdgeRow(rs.getInt(1), rs.getInt(2), rs.getString(3), sign, weight, step);
                },
                datasetId
        );
        long dbLoadNs = System.nanoTime() - dbStart;

        long buildStart = System.nanoTime();
        AdjacencyListGraph.Builder builder = AdjacencyListGraph.builder(dataset.getDirectionality());
        String[] extIds = new String[nodes.size()];
        for (NodeRow node : nodes) {
            int assigned = builder.addVertex(node.externalId());
            if (assigned != node.nodeIndex()) {
                throw new IllegalStateException(
                        "Non-contiguous node_index in dataset " + datasetId
                                + ": expected " + assigned + " but found " + node.nodeIndex());
            }
            extIds[assigned] = node.externalId();
        }
        for (EdgeRow edge : edges) {
            builder.addEdge(
                    extIds[edge.sourceIndex()],
                    extIds[edge.targetIndex()],
                    edge.relationshipType(),
                    edge.edgeSign(),
                    edge.weight(),
                    edge.eventStep()
            );
        }
        AdjacencyListGraph graph = builder.build();
        long buildNs = System.nanoTime() - buildStart;

        return new MaterializedGraph(dataset, graph, dbLoadNs, buildNs);
    }
}
