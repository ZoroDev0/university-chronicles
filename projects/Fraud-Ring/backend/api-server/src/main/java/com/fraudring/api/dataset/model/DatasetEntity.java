package com.fraudring.api.dataset.model;

import com.fraudring.core.model.GraphDirectionality;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "datasets")
public class DatasetEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "name", nullable = false, length = 160)
    private String name;

    @Column(name = "slug", nullable = false, unique = true, length = 180)
    private String slug;

    @Enumerated(EnumType.STRING)
    @Column(name = "origin_category", nullable = false, length = 32)
    private DatasetOriginCategory originCategory;

    @Enumerated(EnumType.STRING)
    @Column(name = "graph_profile", nullable = false, length = 40)
    private GraphProfile graphProfile;

    @Enumerated(EnumType.STRING)
    @Column(name = "directionality", nullable = false, length = 16)
    private GraphDirectionality directionality;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 24)
    private DatasetStatus status = DatasetStatus.DRAFT;

    @Column(name = "original_source", nullable = false, length = 200)
    private String originalSource;

    @Column(name = "source_url")
    private String sourceUrl;

    @Column(name = "publisher", nullable = false, length = 200)
    private String publisher;

    @Column(name = "licence", nullable = false, length = 240)
    private String licence;

    @Column(name = "attribution", nullable = false)
    private String attribution;

    @Column(name = "dataset_version", nullable = false, length = 64)
    private String datasetVersion = "1.0.0";

    @Column(name = "schema_version", nullable = false)
    private int schemaVersion = 1;

    @Column(name = "download_date")
    private LocalDate downloadDate;

    @Column(name = "import_date", nullable = false)
    private Instant importDate = Instant.now();

    @Column(name = "original_filename", length = 255)
    private String originalFilename;

    @Column(name = "file_format", length = 24)
    private String fileFormat;

    @Column(name = "file_checksum_sha256", length = 64)
    private String fileChecksumSha256;

    @Column(name = "original_record_count", nullable = false)
    private long originalRecordCount;

    @Column(name = "imported_record_count", nullable = false)
    private long importedRecordCount;

    @Column(name = "node_count", nullable = false)
    private int nodeCount;

    @Column(name = "edge_count", nullable = false)
    private int edgeCount;

    @Column(name = "isolated_node_count", nullable = false)
    private int isolatedNodeCount;

    @Column(name = "duplicate_count", nullable = false)
    private long duplicateCount;

    @Column(name = "invalid_record_count", nullable = false)
    private long invalidRecordCount;

    @Column(name = "missing_value_count", nullable = false)
    private long missingValueCount;

    @Column(name = "transformation_description", nullable = false)
    private String transformationDescription;

    @Column(name = "generator_seed")
    private Long generatorSeed;

    @Column(name = "generator_version", length = 32)
    private String generatorVersion;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "generator_config", columnDefinition = "jsonb")
    private Map<String, Object> generatorConfig;

    @Column(name = "active_experiment_count", nullable = false)
    private int activeExperimentCount;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public UUID getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public DatasetOriginCategory getOriginCategory() { return originCategory; }
    public void setOriginCategory(DatasetOriginCategory originCategory) { this.originCategory = originCategory; }
    public GraphProfile getGraphProfile() { return graphProfile; }
    public void setGraphProfile(GraphProfile graphProfile) { this.graphProfile = graphProfile; }
    public GraphDirectionality getDirectionality() { return directionality; }
    public void setDirectionality(GraphDirectionality directionality) { this.directionality = directionality; }
    public DatasetStatus getStatus() { return status; }
    public void setStatus(DatasetStatus status) { this.status = status; }
    public String getOriginalSource() { return originalSource; }
    public void setOriginalSource(String originalSource) { this.originalSource = originalSource; }
    public String getSourceUrl() { return sourceUrl; }
    public void setSourceUrl(String sourceUrl) { this.sourceUrl = sourceUrl; }
    public String getPublisher() { return publisher; }
    public void setPublisher(String publisher) { this.publisher = publisher; }
    public String getLicence() { return licence; }
    public void setLicence(String licence) { this.licence = licence; }
    public String getAttribution() { return attribution; }
    public void setAttribution(String attribution) { this.attribution = attribution; }
    public String getDatasetVersion() { return datasetVersion; }
    public void setDatasetVersion(String datasetVersion) { this.datasetVersion = datasetVersion; }
    public int getSchemaVersion() { return schemaVersion; }
    public void setSchemaVersion(int schemaVersion) { this.schemaVersion = schemaVersion; }
    public LocalDate getDownloadDate() { return downloadDate; }
    public void setDownloadDate(LocalDate downloadDate) { this.downloadDate = downloadDate; }
    public Instant getImportDate() { return importDate; }
    public void setImportDate(Instant importDate) { this.importDate = importDate; }
    public String getOriginalFilename() { return originalFilename; }
    public void setOriginalFilename(String originalFilename) { this.originalFilename = originalFilename; }
    public String getFileFormat() { return fileFormat; }
    public void setFileFormat(String fileFormat) { this.fileFormat = fileFormat; }
    public String getFileChecksumSha256() { return fileChecksumSha256; }
    public void setFileChecksumSha256(String fileChecksumSha256) { this.fileChecksumSha256 = fileChecksumSha256; }
    public long getOriginalRecordCount() { return originalRecordCount; }
    public void setOriginalRecordCount(long originalRecordCount) { this.originalRecordCount = originalRecordCount; }
    public long getImportedRecordCount() { return importedRecordCount; }
    public void setImportedRecordCount(long importedRecordCount) { this.importedRecordCount = importedRecordCount; }
    public int getNodeCount() { return nodeCount; }
    public void setNodeCount(int nodeCount) { this.nodeCount = nodeCount; }
    public int getEdgeCount() { return edgeCount; }
    public void setEdgeCount(int edgeCount) { this.edgeCount = edgeCount; }
    public int getIsolatedNodeCount() { return isolatedNodeCount; }
    public void setIsolatedNodeCount(int isolatedNodeCount) { this.isolatedNodeCount = isolatedNodeCount; }
    public long getDuplicateCount() { return duplicateCount; }
    public void setDuplicateCount(long duplicateCount) { this.duplicateCount = duplicateCount; }
    public long getInvalidRecordCount() { return invalidRecordCount; }
    public void setInvalidRecordCount(long invalidRecordCount) { this.invalidRecordCount = invalidRecordCount; }
    public long getMissingValueCount() { return missingValueCount; }
    public void setMissingValueCount(long missingValueCount) { this.missingValueCount = missingValueCount; }
    public String getTransformationDescription() { return transformationDescription; }
    public void setTransformationDescription(String transformationDescription) { this.transformationDescription = transformationDescription; }
    public Long getGeneratorSeed() { return generatorSeed; }
    public void setGeneratorSeed(Long generatorSeed) { this.generatorSeed = generatorSeed; }
    public String getGeneratorVersion() { return generatorVersion; }
    public void setGeneratorVersion(String generatorVersion) { this.generatorVersion = generatorVersion; }
    public Map<String, Object> getGeneratorConfig() { return generatorConfig; }
    public void setGeneratorConfig(Map<String, Object> generatorConfig) { this.generatorConfig = generatorConfig; }
    public int getActiveExperimentCount() { return activeExperimentCount; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
