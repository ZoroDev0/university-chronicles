package com.fraudring.api.report.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public final class ReportDtos {

    private ReportDtos() {
    }

    public record GenerateReportRequest(
            @Size(max = 200) String title,
            @NotBlank String reportType,
            UUID datasetId,
            UUID experimentId,
            @NotBlank String format
    ) {
    }

    public record ReportSummaryDto(
            UUID id,
            String title,
            String reportType,
            UUID datasetId,
            UUID experimentId,
            String format,
            String checksumSha256,
            Instant createdAt
    ) {
    }

    public record ReportDetailDto(
            UUID id,
            String title,
            String reportType,
            UUID datasetId,
            UUID experimentId,
            String format,
            String contentPayload,
            String checksumSha256,
            Instant createdAt
    ) {
    }
}
