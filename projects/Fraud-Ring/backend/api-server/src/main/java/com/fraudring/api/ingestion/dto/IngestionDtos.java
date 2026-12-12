package com.fraudring.api.ingestion.dto;

import com.fraudring.api.dataset.model.DatasetOriginCategory;
import com.fraudring.api.dataset.model.GraphProfile;
import com.fraudring.core.model.GraphDirectionality;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class IngestionDtos {

    private IngestionDtos() {
    }

    public record UploadInspectionResponse(
            UUID importId,
            UUID datasetId,
            String stage,
            String originalFilename,
            String detectedFormat,
            long fileSizeBytes,
            String fileChecksumSha256,
            boolean inferredHeader,
            List<String> detectedColumns,
            List<Map<String, String>> sampleRows
    ) {
    }

    public record ValidateImportRequest(
            @NotBlank @Size(max = 160) String datasetName,
            @NotNull DatasetOriginCategory originCategory,
            @NotNull GraphProfile graphProfile,
            @NotNull GraphDirectionality directionality,
            @NotBlank @Size(max = 200) String originalSource,
            String sourceUrl,
            @NotBlank @Size(max = 200) String publisher,
            @NotBlank @Size(max = 240) String licence,
            @NotBlank String attribution,
            @NotBlank String transformationDescription,
            @NotBlank String sourceColumn,
            @NotBlank String targetColumn,
            String relationshipTypeColumn,
            String defaultRelationshipType,
            String edgeSignColumn,
            Boolean deriveSignFromWeight,
            String weightColumn,
            String eventStepColumn,
            String nodeType,
            Boolean hasHeader,
            String delimiter,
            List<String> explicitIsolatedNodeIds
    ) {
    }

    public record ValidationPreviewResponse(
            UUID importId,
            UUID datasetId,
            String stage,
            long totalSourceRows,
            long acceptedRows,
            long rejectedRows,
            long duplicateDirectedRows,
            long collapsedUndirectedEdges,
            long selfLoopRows,
            long missingIdentifierRows,
            long malformedRows,
            int uniqueNodes,
            int isolatedNodes,
            BigDecimal estimatedQualityScore,
            String projectionMode,
            List<String> warnings,
            List<ImportErrorItem> sampleErrors
    ) {
    }

    public record ImportStatusResponse(
            UUID importId,
            UUID datasetId,
            String stage,
            long fileSizeBytes,
            long acceptedRows,
            long rejectedRows,
            long duplicateRows,
            List<String> warnings,
            Instant startedAt,
            Instant completedAt
    ) {
    }

    public record ImportErrorItem(
            Long id,
            long rowNumber,
            String errorCode,
            String severity,
            String message,
            String rawSnippet
    ) {
    }

    public record QualityReportResponse(
            UUID datasetId,
            BigDecimal qualityScore,
            BigDecimal completenessScore,
            BigDecimal validityScore,
            BigDecimal uniquenessScore,
            String formulaDescription,
            Map<String, Object> metricsBreakdown,
            Instant generatedAt
    ) {
    }
}
