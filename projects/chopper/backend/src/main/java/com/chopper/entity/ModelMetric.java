package com.chopper.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "model_metric", uniqueConstraints = @UniqueConstraint(columnNames = {"model_version_id", "evaluation_split", "metric_name"}))
public class ModelMetric {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "model_version_id")
    private ModelVersion modelVersion;

    @Column(name = "evaluation_split", nullable = false, length = 32)
    private String evaluationSplit;

    @Column(name = "metric_name", nullable = false, length = 32)
    private String metricName;

    @Column(name = "metric_value", nullable = false)
    private double metricValue;

    @Column(name = "metric_std")
    private Double metricStd;

    protected ModelMetric() {
    }

    public ModelMetric(ModelVersion modelVersion, String evaluationSplit, String metricName, double metricValue, Double metricStd) {
        this.modelVersion = modelVersion;
        this.evaluationSplit = evaluationSplit;
        this.metricName = metricName;
        this.metricValue = metricValue;
        this.metricStd = metricStd;
    }

    public void update(double value, Double std) {
        this.metricValue = value;
        this.metricStd = std;
    }

    public Long getId() { return id; }
    public String getEvaluationSplit() { return evaluationSplit; }
    public String getMetricName() { return metricName; }
    public double getMetricValue() { return metricValue; }
    public Double getMetricStd() { return metricStd; }
}
