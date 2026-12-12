package com.fraudring.api.graph.model;

import com.fraudring.api.dataset.model.DatasetEntity;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.HashMap;
import java.util.Map;

@Entity
@Table(
        name = "graph_nodes",
        uniqueConstraints = {
                @UniqueConstraint(name = "uq_graph_nodes_dataset_index", columnNames = {"dataset_id", "node_index"}),
                @UniqueConstraint(name = "uq_graph_nodes_dataset_external", columnNames = {"dataset_id", "external_id"})
        }
)
public class GraphNodeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "dataset_id", nullable = false)
    private DatasetEntity dataset;

    @Column(name = "node_index", nullable = false)
    private int nodeIndex;

    @Column(name = "external_id", nullable = false, length = 128)
    private String externalId;

    @Column(name = "node_type", nullable = false, length = 32)
    private String nodeType = "ACCOUNT";

    @Column(name = "degree", nullable = false)
    private int degree;

    @Column(name = "in_degree", nullable = false)
    private int inDegree;

    @Column(name = "out_degree", nullable = false)
    private int outDegree;

    @Column(name = "source_label", length = 64)
    private String sourceLabel;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "attributes", nullable = false, columnDefinition = "jsonb")
    private Map<String, Object> attributes = new HashMap<>();

    public Long getId() { return id; }
    public DatasetEntity getDataset() { return dataset; }
    public void setDataset(DatasetEntity dataset) { this.dataset = dataset; }
    public int getNodeIndex() { return nodeIndex; }
    public void setNodeIndex(int nodeIndex) { this.nodeIndex = nodeIndex; }
    public String getExternalId() { return externalId; }
    public void setExternalId(String externalId) { this.externalId = externalId; }
    public String getNodeType() { return nodeType; }
    public void setNodeType(String nodeType) { this.nodeType = nodeType; }
    public int getDegree() { return degree; }
    public void setDegree(int degree) { this.degree = degree; }
    public int getInDegree() { return inDegree; }
    public void setInDegree(int inDegree) { this.inDegree = inDegree; }
    public int getOutDegree() { return outDegree; }
    public void setOutDegree(int outDegree) { this.outDegree = outDegree; }
    public String getSourceLabel() { return sourceLabel; }
    public void setSourceLabel(String sourceLabel) { this.sourceLabel = sourceLabel; }
    public Map<String, Object> getAttributes() { return attributes; }
    public void setAttributes(Map<String, Object> attributes) { this.attributes = attributes; }
}
