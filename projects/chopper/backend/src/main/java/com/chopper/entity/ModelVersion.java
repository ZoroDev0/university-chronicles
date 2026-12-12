package com.chopper.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "model_version", uniqueConstraints = @UniqueConstraint(columnNames = {"model_id", "version"}))
public class ModelVersion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "model_id")
    private MlModel model;

    @Column(nullable = false, length = 32)
    private String version;

    @Column(name = "trained_at")
    private OffsetDateTime trainedAt;

    @Column(name = "decision_threshold", nullable = false)
    private double decisionThreshold;

    @Column(name = "calibration_method", nullable = false)
    private String calibrationMethod;

    @Column(name = "training_dataset_id", nullable = false)
    private String trainingDatasetId;

    @Column(name = "random_seed", nullable = false)
    private int randomSeed;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private String hyperparameters = "{}";

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private String dependencies = "{}";

    @Column(name = "is_default", nullable = false)
    private boolean defaultModel;

    @Column(name = "synced_at", nullable = false)
    private OffsetDateTime syncedAt = OffsetDateTime.now();

    @OneToMany(mappedBy = "modelVersion", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ModelMetric> metrics = new ArrayList<>();

    protected ModelVersion() {
    }

    public ModelVersion(MlModel model, String version) {
        this.model = model;
        this.version = version;
    }

    /**
     * Upsert metrics in place (update existing rows, add new ones, drop absent ones). Updating instead of
     * clear-and-insert avoids unique-key clashes, since Hibernate flushes inserts before orphan deletes.
     */
    public void replaceMetrics(List<ModelMetric> newMetrics) {
        java.util.Map<String, ModelMetric> incoming = new java.util.LinkedHashMap<>();
        newMetrics.forEach(m -> incoming.put(m.getEvaluationSplit() + "|" + m.getMetricName(), m));
        metrics.removeIf(m -> !incoming.containsKey(m.getEvaluationSplit() + "|" + m.getMetricName()));
        for (ModelMetric existing : metrics) {
            ModelMetric n = incoming.remove(existing.getEvaluationSplit() + "|" + existing.getMetricName());
            existing.update(n.getMetricValue(), n.getMetricStd());
        }
        metrics.addAll(incoming.values());
    }

    public Long getId() { return id; }
    public MlModel getModel() { return model; }
    public String getVersion() { return version; }
    public OffsetDateTime getTrainedAt() { return trainedAt; }
    public void setTrainedAt(OffsetDateTime trainedAt) { this.trainedAt = trainedAt; }
    public double getDecisionThreshold() { return decisionThreshold; }
    public void setDecisionThreshold(double decisionThreshold) { this.decisionThreshold = decisionThreshold; }
    public String getCalibrationMethod() { return calibrationMethod; }
    public void setCalibrationMethod(String calibrationMethod) { this.calibrationMethod = calibrationMethod; }
    public String getTrainingDatasetId() { return trainingDatasetId; }
    public void setTrainingDatasetId(String trainingDatasetId) { this.trainingDatasetId = trainingDatasetId; }
    public int getRandomSeed() { return randomSeed; }
    public void setRandomSeed(int randomSeed) { this.randomSeed = randomSeed; }
    public String getHyperparameters() { return hyperparameters; }
    public void setHyperparameters(String hyperparameters) { this.hyperparameters = hyperparameters; }
    public String getDependencies() { return dependencies; }
    public void setDependencies(String dependencies) { this.dependencies = dependencies; }
    public boolean isDefaultModel() { return defaultModel; }
    public void setDefaultModel(boolean defaultModel) { this.defaultModel = defaultModel; }
    public OffsetDateTime getSyncedAt() { return syncedAt; }
    public void setSyncedAt(OffsetDateTime syncedAt) { this.syncedAt = syncedAt; }
    public List<ModelMetric> getMetrics() { return metrics; }
}
