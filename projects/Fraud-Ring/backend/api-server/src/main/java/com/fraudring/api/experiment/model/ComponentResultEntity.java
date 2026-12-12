package com.fraudring.api.experiment.model;

import com.fraudring.api.dataset.model.DatasetEntity;
import com.fraudring.api.graph.model.GraphNodeEntity;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
        name = "component_results",
        uniqueConstraints = @UniqueConstraint(name = "uq_component_results_exp_rank", columnNames = {"experiment_id", "component_rank"})
)
public class ComponentResultEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "experiment_id", nullable = false)
    private ExperimentEntity experiment;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "dataset_id", nullable = false)
    private DatasetEntity dataset;

    @Column(name = "component_rank", nullable = false)
    private int componentRank;

    @Column(name = "size", nullable = false)
    private int size;

    @Column(name = "internal_edge_count", nullable = false)
    private int internalEdgeCount;

    @Column(name = "density", nullable = false)
    private double density;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "representative_node_id", nullable = false)
    private GraphNodeEntity representativeNode;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "sample_member_ids", nullable = false, columnDefinition = "jsonb")
    private List<String> sampleMemberIds = new ArrayList<>();

    public Long getId() { return id; }
    public ExperimentEntity getExperiment() { return experiment; }
    public void setExperiment(ExperimentEntity experiment) { this.experiment = experiment; }
    public DatasetEntity getDataset() { return dataset; }
    public void setDataset(DatasetEntity dataset) { this.dataset = dataset; }
    public int getComponentRank() { return componentRank; }
    public void setComponentRank(int componentRank) { this.componentRank = componentRank; }
    public int getSize() { return size; }
    public void setSize(int size) { this.size = size; }
    public int getInternalEdgeCount() { return internalEdgeCount; }
    public void setInternalEdgeCount(int internalEdgeCount) { this.internalEdgeCount = internalEdgeCount; }
    public double getDensity() { return density; }
    public void setDensity(double density) { this.density = density; }
    public GraphNodeEntity getRepresentativeNode() { return representativeNode; }
    public void setRepresentativeNode(GraphNodeEntity representativeNode) { this.representativeNode = representativeNode; }
    public List<String> getSampleMemberIds() { return sampleMemberIds; }
    public void setSampleMemberIds(List<String> sampleMemberIds) { this.sampleMemberIds = sampleMemberIds; }
}
