package com.fraudring.api.graph.model;

import com.fraudring.api.dataset.model.DatasetEntity;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@Entity
@Table(name = "graph_edges")
public class GraphEdgeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "dataset_id", nullable = false)
    private DatasetEntity dataset;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "source_node_id", nullable = false)
    private GraphNodeEntity sourceNode;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "target_node_id", nullable = false)
    private GraphNodeEntity targetNode;

    @Column(name = "source_node_index", nullable = false)
    private int sourceNodeIndex;

    @Column(name = "target_node_index", nullable = false)
    private int targetNodeIndex;

    @Column(name = "relationship_type", nullable = false, length = 48)
    private String relationshipType = "TRANSFER";

    @Column(name = "edge_sign")
    private Short edgeSign;

    @Column(name = "weight")
    private Double weight;

    @Column(name = "event_timestamp")
    private Instant eventTimestamp;

    @Column(name = "event_step")
    private Long eventStep;

    @Column(name = "is_duplicate", nullable = false)
    private boolean duplicate;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "attributes", nullable = false, columnDefinition = "jsonb")
    private Map<String, Object> attributes = new HashMap<>();

    public Long getId() { return id; }
    public DatasetEntity getDataset() { return dataset; }
    public void setDataset(DatasetEntity dataset) { this.dataset = dataset; }
    public GraphNodeEntity getSourceNode() { return sourceNode; }
    public void setSourceNode(GraphNodeEntity sourceNode) { this.sourceNode = sourceNode; }
    public GraphNodeEntity getTargetNode() { return targetNode; }
    public void setTargetNode(GraphNodeEntity targetNode) { this.targetNode = targetNode; }
    public int getSourceNodeIndex() { return sourceNodeIndex; }
    public void setSourceNodeIndex(int sourceNodeIndex) { this.sourceNodeIndex = sourceNodeIndex; }
    public int getTargetNodeIndex() { return targetNodeIndex; }
    public void setTargetNodeIndex(int targetNodeIndex) { this.targetNodeIndex = targetNodeIndex; }
    public String getRelationshipType() { return relationshipType; }
    public void setRelationshipType(String relationshipType) { this.relationshipType = relationshipType; }
    public Short getEdgeSign() { return edgeSign; }
    public void setEdgeSign(Short edgeSign) { this.edgeSign = edgeSign; }
    public Double getWeight() { return weight; }
    public void setWeight(Double weight) { this.weight = weight; }
    public Instant getEventTimestamp() { return eventTimestamp; }
    public void setEventTimestamp(Instant eventTimestamp) { this.eventTimestamp = eventTimestamp; }
    public Long getEventStep() { return eventStep; }
    public void setEventStep(Long eventStep) { this.eventStep = eventStep; }
    public boolean isDuplicate() { return duplicate; }
    public void setDuplicate(boolean duplicate) { this.duplicate = duplicate; }
    public Map<String, Object> getAttributes() { return attributes; }
    public void setAttributes(Map<String, Object> attributes) { this.attributes = attributes; }
}
