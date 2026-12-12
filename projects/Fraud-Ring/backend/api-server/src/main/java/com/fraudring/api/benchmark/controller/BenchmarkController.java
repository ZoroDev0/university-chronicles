package com.fraudring.api.benchmark.controller;

import com.fraudring.api.benchmark.dto.BenchmarkDtos;
import com.fraudring.api.benchmark.service.BenchmarkService;
import com.fraudring.api.common.ApiResponse;
import com.fraudring.api.common.PagedApiResponse;
import com.fraudring.api.common.RequestIdFilter;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/benchmarks")
public class BenchmarkController {

    private final BenchmarkService benchmarkService;

    public BenchmarkController(BenchmarkService benchmarkService) {
        this.benchmarkService = benchmarkService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<BenchmarkDtos.BenchmarkAcceptedResponse>> startBenchmark(
            @Valid @RequestBody BenchmarkDtos.StartBenchmarkRequest request
    ) {
        BenchmarkDtos.BenchmarkAcceptedResponse accepted = benchmarkService.submitBenchmark(request);
        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(ApiResponse.of(accepted, RequestIdFilter.currentRequestId()));
    }

    @GetMapping
    public PagedApiResponse<BenchmarkDtos.BenchmarkStatusResponse> listBenchmarks(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        int safeSize = Math.max(1, Math.min(size, 100));
        int safePage = Math.max(0, page);
        return PagedApiResponse.from(
                benchmarkService.listBenchmarks(PageRequest.of(safePage, safeSize)),
                RequestIdFilter.currentRequestId()
        );
    }

    @GetMapping("/{experimentId}/status")
    public ApiResponse<BenchmarkDtos.BenchmarkStatusResponse> getStatus(@PathVariable UUID experimentId) {
        return ApiResponse.of(benchmarkService.getStatus(experimentId), RequestIdFilter.currentRequestId());
    }

    @GetMapping("/{experimentId}/results")
    public ApiResponse<BenchmarkDtos.BenchmarkResultsResponse> getResults(@PathVariable UUID experimentId) {
        return ApiResponse.of(benchmarkService.getResults(experimentId), RequestIdFilter.currentRequestId());
    }

    @GetMapping("/compare")
    public ApiResponse<BenchmarkDtos.BenchmarkComparisonResponse> compare(
            @RequestParam List<UUID> experimentIds
    ) {
        return ApiResponse.of(benchmarkService.compareBenchmarks(experimentIds), RequestIdFilter.currentRequestId());
    }

    @GetMapping(value = "/{experimentId}/export.csv", produces = "text/csv")
    public ResponseEntity<String> exportCsv(@PathVariable UUID experimentId) {
        String csv = benchmarkService.exportCsv(experimentId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("text/csv;charset=UTF-8"))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"benchmark-" + experimentId + ".csv\"")
                .body(csv);
    }
}
