package com.chopper.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;

@Entity
@Table(name = "dataset_metadata")
public class DatasetMetadata {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "dataset_id", nullable = false, unique = true)
    private String datasetId;

    @Column(nullable = false)
    private String name;

    private String source;

    @Column(length = 64)
    private String sha256;

    @Column(name = "row_count", nullable = false)
    private int rowCount;

    @Column(name = "column_count", nullable = false)
    private int columnCount;

    private Double prevalence;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "class_counts", nullable = false, columnDefinition = "jsonb")
    private String classCounts = "{}";

    @Column(name = "synced_at", nullable = false)
    private OffsetDateTime syncedAt = OffsetDateTime.now();

    protected DatasetMetadata() {
    }

    public DatasetMetadata(String datasetId) {
        this.datasetId = datasetId;
    }

    public Long getId() { return id; }
    public String getDatasetId() { return datasetId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public String getSha256() { return sha256; }
    public void setSha256(String sha256) { this.sha256 = sha256; }
    public int getRowCount() { return rowCount; }
    public void setRowCount(int rowCount) { this.rowCount = rowCount; }
    public int getColumnCount() { return columnCount; }
    public void setColumnCount(int columnCount) { this.columnCount = columnCount; }
    public Double getPrevalence() { return prevalence; }
    public void setPrevalence(Double prevalence) { this.prevalence = prevalence; }
    public String getClassCounts() { return classCounts; }
    public void setClassCounts(String classCounts) { this.classCounts = classCounts; }
    public OffsetDateTime getSyncedAt() { return syncedAt; }
    public void setSyncedAt(OffsetDateTime syncedAt) { this.syncedAt = syncedAt; }
}
