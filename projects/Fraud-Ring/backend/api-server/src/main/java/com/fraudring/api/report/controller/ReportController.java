package com.fraudring.api.report.controller;

import com.fraudring.api.common.ApiResponse;
import com.fraudring.api.common.PagedApiResponse;
import com.fraudring.api.common.RequestIdFilter;
import com.fraudring.api.report.dto.ReportDtos;
import com.fraudring.api.report.service.ReportService;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ReportDtos.ReportDetailDto>> generateReport(
            @Valid @RequestBody ReportDtos.GenerateReportRequest request
    ) {
        ReportDtos.ReportDetailDto created = reportService.generateReport(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.of(created, RequestIdFilter.currentRequestId()));
    }

    @GetMapping
    public PagedApiResponse<ReportDtos.ReportSummaryDto> listReports(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        int safeSize = Math.max(1, Math.min(size, 100));
        int safePage = Math.max(0, page);
        return PagedApiResponse.from(
                reportService.listReports(PageRequest.of(safePage, safeSize)),
                RequestIdFilter.currentRequestId()
        );
    }

    @GetMapping("/{reportId}")
    public ApiResponse<ReportDtos.ReportDetailDto> getReport(@PathVariable UUID reportId) {
        return ApiResponse.of(reportService.getReport(reportId), RequestIdFilter.currentRequestId());
    }

    @GetMapping("/{reportId}/download")
    public ResponseEntity<String> downloadReport(@PathVariable UUID reportId) {
        ReportDtos.ReportDetailDto report = reportService.getReport(reportId);
        String ext;
        MediaType mediaType;
        switch (report.format()) {
            case "MARKDOWN" -> {
                ext = "md";
                mediaType = MediaType.parseMediaType("text/markdown;charset=UTF-8");
            }
            case "CSV" -> {
                ext = "csv";
                mediaType = MediaType.parseMediaType("text/csv;charset=UTF-8");
            }
            case "HTML" -> {
                ext = "html";
                mediaType = MediaType.TEXT_HTML;
            }
            default -> {
                ext = "json";
                mediaType = MediaType.APPLICATION_JSON;
            }
        }
        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"report-" + reportId + "." + ext + "\"")
                .body(report.contentPayload());
    }
}
