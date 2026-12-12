package com.fraudring.api.ingestion.model;

import jakarta.persistence.*;

@Entity
@Table(name = "import_errors")
public class ImportErrorEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "import_id", nullable = false)
    private DatasetImportEntity datasetImport;

    @Column(name = "row_number", nullable = false)
    private long rowNumber;

    @Column(name = "error_code", nullable = false, length = 48)
    private String errorCode;

    @Column(name = "severity", nullable = false, length = 16)
    private String severity;

    @Column(name = "message", nullable = false)
    private String message;

    @Column(name = "raw_snippet", length = 512)
    private String rawSnippet;

    public Long getId() { return id; }
    public DatasetImportEntity getDatasetImport() { return datasetImport; }
    public void setDatasetImport(DatasetImportEntity datasetImport) { this.datasetImport = datasetImport; }
    public long getRowNumber() { return rowNumber; }
    public void setRowNumber(long rowNumber) { this.rowNumber = rowNumber; }
    public String getErrorCode() { return errorCode; }
    public void setErrorCode(String errorCode) { this.errorCode = errorCode; }
    public String getSeverity() { return severity; }
    public void setSeverity(String severity) { this.severity = severity; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public String getRawSnippet() { return rawSnippet; }
    public void setRawSnippet(String rawSnippet) { this.rawSnippet = rawSnippet; }
}
