package com.fraudring.api.graph.controller;

import com.fraudring.api.common.ApiResponse;
import com.fraudring.api.common.PagedApiResponse;
import com.fraudring.api.common.RequestIdFilter;
import com.fraudring.api.graph.dto.GraphExplorerDtos;
import com.fraudring.api.graph.service.GraphExplorerService;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/datasets/{datasetId}/graph")
public class GraphExplorerController {

    private final GraphExplorerService explorerService;

    public GraphExplorerController(GraphExplorerService explorerService) {
        this.explorerService = explorerService;
    }

    @GetMapping("/summary")
    public ApiResponse<GraphExplorerDtos.GraphSummaryResponse> getSummary(@PathVariable UUID datasetId) {
        return ApiResponse.of(explorerService.getSummary(datasetId), RequestIdFilter.currentRequestId());
    }

    @GetMapping("/nodes")
    public PagedApiResponse<GraphExplorerDtos.GraphNodeDto> listNodes(
            @PathVariable UUID datasetId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String nodeType,
            @RequestParam(required = false) Boolean isolatedOnly,
            @RequestParam(required = false) Integer minDegree,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size
    ) {
        return explorerService.listNodes(datasetId, search, nodeType, isolatedOnly, minDegree,
                page, size, RequestIdFilter.currentRequestId());
    }

    @GetMapping("/edges")
    public PagedApiResponse<GraphExplorerDtos.GraphEdgeDto> listEdges(
            @PathVariable UUID datasetId,
            @RequestParam(required = false) String relationshipType,
            @RequestParam(required = false) String nodeId,
            @RequestParam(defaultValue = "true") boolean includeDuplicates,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size
    ) {
        return explorerService.listEdges(datasetId, relationshipType, nodeId, includeDuplicates,
                page, size, RequestIdFilter.currentRequestId());
    }

    @GetMapping("/subgraph")
    public ApiResponse<GraphExplorerDtos.SubgraphResponse> getSubgraph(
            @PathVariable UUID datasetId,
            @RequestParam(defaultValue = "TOP_COMPONENTS") String mode,
            @RequestParam(required = false) Integer componentRank,
            @RequestParam(required = false) String relationshipType,
            @RequestParam(defaultValue = "true") boolean includeIsolated,
            @RequestParam(required = false) Integer maxNodes,
            @RequestParam(required = false) Integer maxEdges
    ) {
        return ApiResponse.of(
                explorerService.getSubgraph(datasetId, mode, componentRank, relationshipType,
                        includeIsolated, maxNodes, maxEdges),
                RequestIdFilter.currentRequestId()
        );
    }

    @GetMapping("/nodes/{externalId}/neighborhood")
    public ApiResponse<GraphExplorerDtos.SubgraphResponse> getNeighborhood(
            @PathVariable UUID datasetId,
            @PathVariable String externalId,
            @RequestParam(defaultValue = "1") int depth,
            @RequestParam(required = false) String relationshipType,
            @RequestParam(required = false) Integer maxNodes
    ) {
        return ApiResponse.of(
                explorerService.getNeighborhood(datasetId, externalId, depth, relationshipType, maxNodes),
                RequestIdFilter.currentRequestId()
        );
    }

    @GetMapping("/components")
    public PagedApiResponse<GraphExplorerDtos.ComponentSummaryDto> listComponents(
            @PathVariable UUID datasetId,
            @RequestParam(defaultValue = "1") int minSize,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size
    ) {
        return explorerService.listComponents(datasetId, minSize, page, size, RequestIdFilter.currentRequestId());
    }

    @GetMapping("/components/{componentRank}/members")
    public PagedApiResponse<GraphExplorerDtos.GraphNodeDto> listComponentMembers(
            @PathVariable UUID datasetId,
            @PathVariable int componentRank,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size
    ) {
        return explorerService.listComponentMembers(datasetId, componentRank, page, size, RequestIdFilter.currentRequestId());
    }
}
