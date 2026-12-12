package com.fraudring.api.ingestion.model;

import com.fraudring.api.dataset.model.DatasetEntity;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "dataset_imports")
public class DatasetImportEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "dataset_id", nullable = false)
    private DatasetEntity dataset;

    @Column(name = "stage", nullable = false, length = 24)
    private String stage = "UPLOADED";

    @Column(name = "staged_file_path")
    private String stagedFilePath;

    @Column(name = "file_size_bytes", nullable = false)
    private long fileSizeBytes;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "detected_columns", columnDefinition = "jsonb")
    private List<String> detectedColumns;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "column_mapping", columnDefinition = "jsonb")
    private Map<String, Object> columnMapping;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "preview_sample", columnDefinition = "jsonb")
    private Map<String, Object> previewSample;

    @Column(name = "accepted_rows", nullable = false)
    private long acceptedRows;

    @Column(name = "rejected_rows", nullable = false)
    private long rejectedRows;

    @Column(name = "duplicate_rows", nullable = false)
    private long duplicateRows;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "warnings", nullable = false, columnDefinition = "jsonb")
    private List<String> warnings = new ArrayList<>();

    @Column(name = "started_at", nullable = false, updatable = false)
    private Instant startedAt = Instant.now();

    @Column(name = "completed_at")
    private Instant completedAt;

    public UUID getId() { return id; }
    public DatasetEntity getDataset() { return dataset; }
    public void setDataset(DatasetEntity dataset) { this.dataset = dataset; }
    public String getStage() { return stage; }
    public void setStage(String stage) { this.stage = stage; }
    public String getStagedFilePath() { return stagedFilePath; }
    public void setStagedFilePath(String stagedFilePath) { this.stagedFilePath = stagedFilePath; }
    public long getFileSizeBytes() { return fileSizeBytes; }
    public void setFileSizeBytes(long fileSizeBytes) { this.fileSizeBytes = fileSizeBytes; }
    public List<String> getDetectedColumns() { return detectedColumns; }
    public void setDetectedColumns(List<String> detectedColumns) { this.detectedColumns = detectedColumns; }
    public Map<String, Object> getColumnMapping() { return columnMapping; }
    public void setColumnMapping(Map<String, Object> columnMapping) { this.columnMapping = columnMapping; }
    public Map<String, Object> getPreviewSample() { return previewSample; }
    public void setPreviewSample(Map<String, Object> previewSample) { this.previewSample = previewSample; }
    public long getAcceptedRows() { return acceptedRows; }
    public void setAcceptedRows(long acceptedRows) { this.acceptedRows = acceptedRows; }
    public long getRejectedRows() { return rejectedRows; }
    public void setRejectedRows(long rejectedRows) { this.rejectedRows = rejectedRows; }
    public long getDuplicateRows() { return duplicateRows; }
    public void setDuplicateRows(long duplicateRows) { this.duplicateRows = duplicateRows; }
    public List<String> getWarnings() { return warnings; }
    public void setWarnings(List<String> warnings) { this.warnings = warnings; }
    public Instant getStartedAt() { return startedAt; }
    public Instant getCompletedAt() { return completedAt; }
    public void setCompletedAt(Instant completedAt) { this.completedAt = completedAt; }
}
