package com.fraudring.api.algorithm.controller;

import com.fraudring.api.algorithm.dto.AlgorithmDtos;
import com.fraudring.api.algorithm.service.AlgorithmLabService;
import com.fraudring.api.common.ApiResponse;
import com.fraudring.api.common.PagedApiResponse;
import com.fraudring.api.common.RequestIdFilter;
import com.fraudring.api.graph.dto.GraphExplorerDtos;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/algorithms")
public class AlgorithmLabController {

    private final AlgorithmLabService algorithmLabService;

    public AlgorithmLabController(AlgorithmLabService algorithmLabService) {
        this.algorithmLabService = algorithmLabService;
    }

    @PostMapping("/execute")
    public ApiResponse<AlgorithmDtos.AlgorithmExecutionResponse> execute(
            @Valid @RequestBody AlgorithmDtos.ExecuteAlgorithmRequest request
    ) {
        return ApiResponse.of(algorithmLabService.executeSingle(request), RequestIdFilter.currentRequestId());
    }

    @PostMapping("/compare")
    public ApiResponse<AlgorithmDtos.AlgorithmComparisonResponse> compare(
            @Valid @RequestBody AlgorithmDtos.CompareAlgorithmsRequest request
    ) {
        return ApiResponse.of(algorithmLabService.compareAlgorithms(request), RequestIdFilter.currentRequestId());
    }

    @GetMapping("/experiments/{experimentId}")
    public ApiResponse<Map<String, Object>> getExperiment(@PathVariable UUID experimentId) {
        return ApiResponse.of(algorithmLabService.getExperiment(experimentId), RequestIdFilter.currentRequestId());
    }

    @GetMapping("/experiments/{experimentId}/components")
    public PagedApiResponse<GraphExplorerDtos.ComponentSummaryDto> getExperimentComponents(
            @PathVariable UUID experimentId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size
    ) {
        return algorithmLabService.getExperimentComponents(experimentId, page, size, RequestIdFilter.currentRequestId());
    }

    @PostMapping("/experiments/{experimentId}/validate")
    public ApiResponse<AlgorithmDtos.ValidationSummaryDto> validateExperiment(@PathVariable UUID experimentId) {
        return ApiResponse.of(algorithmLabService.revalidateExperiment(experimentId), RequestIdFilter.currentRequestId());
    }
}
