package com.fraudring.api.ingestion.model;

import com.fraudring.api.dataset.model.DatasetEntity;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "dataset_quality_reports")
public class DatasetQualityReportEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "dataset_id", nullable = false, unique = true)
    private DatasetEntity dataset;

    @Column(name = "quality_score", nullable = false, precision = 5, scale = 2)
    private BigDecimal qualityScore;

    @Column(name = "completeness_score", nullable = false, precision = 5, scale = 2)
    private BigDecimal completenessScore;

    @Column(name = "validity_score", nullable = false, precision = 5, scale = 2)
    private BigDecimal validityScore;

    @Column(name = "uniqueness_score", nullable = false, precision = 5, scale = 2)
    private BigDecimal uniquenessScore;

    @Column(name = "formula_description", nullable = false)
    private String formulaDescription;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "metrics_breakdown", nullable = false, columnDefinition = "jsonb")
    private Map<String, Object> metricsBreakdown;

    @Column(name = "generated_at", nullable = false)
    private Instant generatedAt = Instant.now();

    public UUID getId() { return id; }
    public DatasetEntity getDataset() { return dataset; }
    public void setDataset(DatasetEntity dataset) { this.dataset = dataset; }
    public BigDecimal getQualityScore() { return qualityScore; }
    public void setQualityScore(BigDecimal qualityScore) { this.qualityScore = qualityScore; }
    public BigDecimal getCompletenessScore() { return completenessScore; }
    public void setCompletenessScore(BigDecimal completenessScore) { this.completenessScore = completenessScore; }
    public BigDecimal getValidityScore() { return validityScore; }
    public void setValidityScore(BigDecimal validityScore) { this.validityScore = validityScore; }
    public BigDecimal getUniquenessScore() { return uniquenessScore; }
    public void setUniquenessScore(BigDecimal uniquenessScore) { this.uniquenessScore = uniquenessScore; }
    public String getFormulaDescription() { return formulaDescription; }
    public void setFormulaDescription(String formulaDescription) { this.formulaDescription = formulaDescription; }
    public Map<String, Object> getMetricsBreakdown() { return metricsBreakdown; }
    public void setMetricsBreakdown(Map<String, Object> metricsBreakdown) { this.metricsBreakdown = metricsBreakdown; }
    public Instant getGeneratedAt() { return generatedAt; }
    public void setGeneratedAt(Instant generatedAt) { this.generatedAt = generatedAt; }
}
