package com.fraudring.api.report.model;

import com.fraudring.api.dataset.model.DatasetEntity;
import com.fraudring.api.experiment.model.ExperimentEntity;
import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "report_exports")
public class ReportExportEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "title", nullable = false, length = 200)
    private String title;

    @Column(name = "report_type", nullable = false, length = 32)
    private String reportType;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "dataset_id")
    private DatasetEntity dataset;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "experiment_id")
    private ExperimentEntity experiment;

    @Column(name = "format", nullable = false, length = 16)
    private String format;

    @Column(name = "content_payload", nullable = false)
    private String contentPayload;

    @Column(name = "checksum_sha256", nullable = false, length = 64)
    private String checksumSha256;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public UUID getId() { return id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getReportType() { return reportType; }
    public void setReportType(String reportType) { this.reportType = reportType; }
    public DatasetEntity getDataset() { return dataset; }
    public void setDataset(DatasetEntity dataset) { this.dataset = dataset; }
    public ExperimentEntity getExperiment() { return experiment; }
    public void setExperiment(ExperimentEntity experiment) { this.experiment = experiment; }
    public String getFormat() { return format; }
    public void setFormat(String format) { this.format = format; }
    public String getContentPayload() { return contentPayload; }
    public void setContentPayload(String contentPayload) { this.contentPayload = contentPayload; }
    public String getChecksumSha256() { return checksumSha256; }
    public void setChecksumSha256(String checksumSha256) { this.checksumSha256 = checksumSha256; }
    public Instant getCreatedAt() { return createdAt; }
}
