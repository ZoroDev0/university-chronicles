package com.fraudring.api.dataset.dto;

import com.fraudring.api.dataset.model.DatasetOriginCategory;
import com.fraudring.api.dataset.model.DatasetStatus;
import com.fraudring.api.dataset.model.GraphProfile;
import com.fraudring.core.generator.TopologyType;
import com.fraudring.core.model.GraphDirectionality;
import jakarta.validation.constraints.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class DatasetDtos {

    private DatasetDtos() {
    }

    public record DatasetSummaryResponse(
            UUID id,
            String name,
            String slug,
            DatasetOriginCategory originCategory,
            GraphProfile graphProfile,
            GraphDirectionality directionality,
            String projectionModeForUndirectedAnalysis,
            DatasetStatus status,
            String originalSource,
            String publisher,
            String licence,
            int nodeCount,
            int edgeCount,
            int isolatedNodeCount,
            long duplicateCount,
            long invalidRecordCount,
            int activeExperimentCount,
            Instant importDate,
            Instant createdAt
    ) {
    }

    public record DatasetDetailResponse(
            UUID id,
            String name,
            String slug,
            DatasetOriginCategory originCategory,
            GraphProfile graphProfile,
            GraphDirectionality directionality,
            String projectionModeForUndirectedAnalysis,
            DatasetStatus status,
            String originalSource,
            String sourceUrl,
            String publisher,
            String licence,
            String attribution,
            String datasetVersion,
            int schemaVersion,
            LocalDate downloadDate,
            Instant importDate,
            String originalFilename,
            String fileFormat,
            String fileChecksumSha256,
            long originalRecordCount,
            long importedRecordCount,
            int nodeCount,
            int edgeCount,
            int isolatedNodeCount,
            long duplicateCount,
            long invalidRecordCount,
            long missingValueCount,
            String transformationDescription,
            Long generatorSeed,
            String generatorVersion,
            Map<String, Object> generatorConfig,
            int activeExperimentCount,
            Instant createdAt,
            Instant updatedAt,
            String epistemicNotice
    ) {
    }

    public record UpdateDatasetRequest(
            @Size(min = 2, max = 160) String name,
            @Size(max = 200) String originalSource,
            String sourceUrl,
            @Size(max = 200) String publisher,
            @Size(max = 240) String licence,
            String attribution,
            String transformationDescription
    ) {
    }

    public record GenerateSyntheticDatasetRequest(
            @NotBlank @Size(max = 160) String name,
            @Min(0) @Max(200_000) int vertexCount,
            @Min(0) @Max(1_000_000) int targetEdgeCount,
            long seed,
            @NotNull TopologyType topology,
            @Min(0) @Max(10_000) int clusterCount,
            @DecimalMin("0.0") @DecimalMax("100.0") double isolatedPercentage,
            @DecimalMin("0.0") @DecimalMax("100.0") double duplicateEdgePercentage,
            Map<String, Double> relationshipTypeDistribution
    ) {
    }

    public record DatasetStatisticsResponse(
            UUID datasetId,
            int vertexCount,
            int edgeCount,
            int isolatedNodeCount,
            double isolatedNodeRatio,
            int minDegree,
            double avgDegree,
            int maxDegree,
            double undirectedDensity,
            Map<String, Long> relationshipTypeCounts,
            Map<String, Long> nodeTypeCounts,
            long signedPositiveEdges,
            long signedNegativeEdges,
            long unsignedEdges
    ) {
    }

    public record GraphPreviewResponse(
            UUID datasetId,
            int totalVertices,
            int totalEdges,
            boolean truncated,
            List<PreviewNode> nodes,
            List<PreviewEdge> edges
    ) {
        public record PreviewNode(int nodeIndex, String externalId, String nodeType, int degree, String sourceLabel) {
        }
        public record PreviewEdge(long id, int sourceNodeIndex, int targetNodeIndex, String sourceExternalId,
                                  String targetExternalId, String relationshipType, Short edgeSign, Double weight) {
        }
    }
}
