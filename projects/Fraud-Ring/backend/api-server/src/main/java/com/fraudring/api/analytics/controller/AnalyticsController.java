package com.fraudring.api.analytics.controller;

import com.fraudring.api.analytics.service.AnalyticsService;
import com.fraudring.api.common.ApiResponse;
import com.fraudring.api.common.RequestIdFilter;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/overview")
    public ApiResponse<Map<String, Object>> getOverview() {
        return ApiResponse.of(analyticsService.getOverview(), RequestIdFilter.currentRequestId());
    }

    @GetMapping("/datasets/{datasetId}/components")
    public ApiResponse<Map<String, Object>> getDatasetComponents(@PathVariable UUID datasetId) {
        return ApiResponse.of(analyticsService.getDatasetComponentAnalytics(datasetId), RequestIdFilter.currentRequestId());
    }

    @GetMapping("/scaling")
    public ApiResponse<Map<String, Object>> getScaling(@RequestParam(required = false) String environmentTarget) {
        return ApiResponse.of(analyticsService.getScalingAnalytics(environmentTarget), RequestIdFilter.currentRequestId());
    }

    @GetMapping("/incremental")
    public ApiResponse<Map<String, Object>> getIncremental() {
        return ApiResponse.of(analyticsService.getIncrementalAnalytics(), RequestIdFilter.currentRequestId());
    }
}
