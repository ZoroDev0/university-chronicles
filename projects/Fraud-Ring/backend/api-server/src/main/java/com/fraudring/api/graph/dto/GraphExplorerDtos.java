package com.fraudring.api.graph.dto;

import com.fraudring.core.model.GraphDirectionality;

import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class GraphExplorerDtos {

    private GraphExplorerDtos() {
    }

    public record GraphSummaryResponse(
            UUID datasetId,
            String datasetName,
            String graphProfile,
            GraphDirectionality directionality,
            String projectionMode,
            int vertexCount,
            int edgeCount,
            int isolatedNodeCount,
            double avgDegree,
            int maxDegree,
            double undirectedDensity,
            List<String> relationshipTypes,
            UUID latestVerifiedExperimentId,
            Integer verifiedComponentCount,
            Integer largestComponentSize,
            String epistemicNotice
    ) {
    }

    public record GraphNodeDto(
            long id,
            int nodeIndex,
            String externalId,
            String nodeType,
            int degree,
            int inDegree,
            int outDegree,
            String sourceLabel,
            Integer componentRank
    ) {
    }

    public record GraphEdgeDto(
            long id,
            int sourceNodeIndex,
            int targetNodeIndex,
            String sourceExternalId,
            String targetExternalId,
            String relationshipType,
            Short edgeSign,
            Double weight,
            Long eventStep,
            boolean duplicate
    ) {
    }

    public record SubgraphResponse(
            UUID datasetId,
            String mode,
            GraphDirectionality directionality,
            String projectionMode,
            int totalVerticesInDataset,
            int totalEdgesInDataset,
            int returnedVertices,
            int returnedEdges,
            boolean truncated,
            List<GraphNodeDto> nodes,
            List<GraphEdgeDto> edges,
            Map<String, Object> metadata
    ) {
    }

    public record ComponentSummaryDto(
            long id,
            UUID experimentId,
            int componentRank,
            int size,
            int internalEdgeCount,
            double density,
            String representativeExternalId,
            List<String> sampleMemberIds
    ) {
    }
}
