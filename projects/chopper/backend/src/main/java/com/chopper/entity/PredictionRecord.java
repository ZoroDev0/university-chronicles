package com.chopper.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;

/** Optional audit trail of predictions. Raw inputs are stored only if explicitly enabled. */
@Entity
@Table(name = "prediction_record")
public class PredictionRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt = OffsetDateTime.now();

    @Column(name = "model_name", nullable = false, length = 64)
    private String modelName;

    @Column(name = "model_version", nullable = false, length = 32)
    private String modelVersion;

    @Column(name = "predicted_class", nullable = false)
    private short predictedClass;

    @Column(nullable = false)
    private double probability;

    @Column(nullable = false)
    private double threshold;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "top_features", nullable = false, columnDefinition = "jsonb")
    private String topFeatures = "[]";

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "input_features", columnDefinition = "jsonb")
    private String inputFeatures;

    protected PredictionRecord() {
    }

    public PredictionRecord(String modelName, String modelVersion, int predictedClass, double probability, double threshold) {
        this.modelName = modelName;
        this.modelVersion = modelVersion;
        this.predictedClass = (short) predictedClass;
        this.probability = probability;
        this.threshold = threshold;
    }

    public Long getId() { return id; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public String getModelName() { return modelName; }
    public String getModelVersion() { return modelVersion; }
    public int getPredictedClass() { return predictedClass; }
    public double getProbability() { return probability; }
    public double getThreshold() { return threshold; }
    public String getTopFeatures() { return topFeatures; }
    public void setTopFeatures(String topFeatures) { this.topFeatures = topFeatures; }
    public String getInputFeatures() { return inputFeatures; }
    public void setInputFeatures(String inputFeatures) { this.inputFeatures = inputFeatures; }
}
