package com.fraudring.api.experiment.model;

import com.fraudring.api.dataset.model.DatasetEntity;
import com.fraudring.core.model.ProjectionMode;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "experiments")
public class ExperimentEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "dataset_id", nullable = false)
    private DatasetEntity dataset;

    @Column(name = "dataset_schema_version", nullable = false)
    private int datasetSchemaVersion = 1;

    @Enumerated(EnumType.STRING)
    @Column(name = "experiment_type", nullable = false, length = 32)
    private ExperimentType experimentType;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 24)
    private ExperimentStatus status = ExperimentStatus.QUEUED;

    @Enumerated(EnumType.STRING)
    @Column(name = "projection_mode", nullable = false, length = 32)
    private ProjectionMode projectionMode;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "configuration", nullable = false, columnDefinition = "jsonb")
    private Map<String, Object> configuration = new HashMap<>();

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "environment_metadata", nullable = false, columnDefinition = "jsonb")
    private Map<String, Object> environmentMetadata = new HashMap<>();

    @Column(name = "db_load_time_ns")
    private Long dbLoadTimeNs;

    @Column(name = "graph_build_time_ns")
    private Long graphBuildTimeNs;

    @Column(name = "correctness_verified")
    private Boolean correctnessVerified;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "correctness_report", columnDefinition = "jsonb")
    private Map<String, Object> correctnessReport;

    @Column(name = "component_count")
    private Integer componentCount;

    @Column(name = "largest_component_size")
    private Integer largestComponentSize;

    @Column(name = "isolated_component_count")
    private Integer isolatedComponentCount;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "summary_metrics", columnDefinition = "jsonb")
    private Map<String, Object> summaryMetrics;

    @Column(name = "error_message")
    private String errorMessage;

    @Column(name = "started_at")
    private Instant startedAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public UUID getId() { return id; }
    public DatasetEntity getDataset() { return dataset; }
    public void setDataset(DatasetEntity dataset) { this.dataset = dataset; }
    public int getDatasetSchemaVersion() { return datasetSchemaVersion; }
    public void setDatasetSchemaVersion(int datasetSchemaVersion) { this.datasetSchemaVersion = datasetSchemaVersion; }
    public ExperimentType getExperimentType() { return experimentType; }
    public void setExperimentType(ExperimentType experimentType) { this.experimentType = experimentType; }
    public ExperimentStatus getStatus() { return status; }
    public void setStatus(ExperimentStatus status) { this.status = status; }
    public ProjectionMode getProjectionMode() { return projectionMode; }
    public void setProjectionMode(ProjectionMode projectionMode) { this.projectionMode = projectionMode; }
    public Map<String, Object> getConfiguration() { return configuration; }
    public void setConfiguration(Map<String, Object> configuration) { this.configuration = configuration; }
    public Map<String, Object> getEnvironmentMetadata() { return environmentMetadata; }
    public void setEnvironmentMetadata(Map<String, Object> environmentMetadata) { this.environmentMetadata = environmentMetadata; }
    public Long getDbLoadTimeNs() { return dbLoadTimeNs; }
    public void setDbLoadTimeNs(Long dbLoadTimeNs) { this.dbLoadTimeNs = dbLoadTimeNs; }
    public Long getGraphBuildTimeNs() { return graphBuildTimeNs; }
    public void setGraphBuildTimeNs(Long graphBuildTimeNs) { this.graphBuildTimeNs = graphBuildTimeNs; }
    public Boolean getCorrectnessVerified() { return correctnessVerified; }
    public void setCorrectnessVerified(Boolean correctnessVerified) { this.correctnessVerified = correctnessVerified; }
    public Map<String, Object> getCorrectnessReport() { return correctnessReport; }
    public void setCorrectnessReport(Map<String, Object> correctnessReport) { this.correctnessReport = correctnessReport; }
    public Integer getComponentCount() { return componentCount; }
    public void setComponentCount(Integer componentCount) { this.componentCount = componentCount; }
    public Integer getLargestComponentSize() { return largestComponentSize; }
    public void setLargestComponentSize(Integer largestComponentSize) { this.largestComponentSize = largestComponentSize; }
    public Integer getIsolatedComponentCount() { return isolatedComponentCount; }
    public void setIsolatedComponentCount(Integer isolatedComponentCount) { this.isolatedComponentCount = isolatedComponentCount; }
    public Map<String, Object> getSummaryMetrics() { return summaryMetrics; }
    public void setSummaryMetrics(Map<String, Object> summaryMetrics) { this.summaryMetrics = summaryMetrics; }
    public String getErrorMessage() { return errorMessage; }
    public void setErrorMessage(String errorMessage) { this.errorMessage = errorMessage; }
    public Instant getStartedAt() { return startedAt; }
    public void setStartedAt(Instant startedAt) { this.startedAt = startedAt; }
    public Instant getCompletedAt() { return completedAt; }
    public void setCompletedAt(Instant completedAt) { this.completedAt = completedAt; }
    public Instant getCreatedAt() { return createdAt; }
}
