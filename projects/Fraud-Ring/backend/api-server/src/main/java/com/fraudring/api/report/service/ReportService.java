package com.fraudring.api.report.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fraudring.api.analytics.service.AnalyticsService;
import com.fraudring.api.benchmark.dto.BenchmarkDtos;
import com.fraudring.api.benchmark.service.BenchmarkService;
import com.fraudring.api.common.ApiExceptions;
import com.fraudring.api.dataset.dto.DatasetDtos;
import com.fraudring.api.dataset.model.DatasetEntity;
import com.fraudring.api.dataset.service.DatasetService;
import com.fraudring.api.experiment.model.ExperimentEntity;
import com.fraudring.api.experiment.repository.ExperimentRepository;
import com.fraudring.api.report.dto.ReportDtos;
import com.fraudring.api.report.model.ReportExportEntity;
import com.fraudring.api.report.repository.ReportExportRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.*;

/**
 * Generates reproducible analytical reports strictly from persisted datasets and experiments.
 * Every generated report includes explicit provenance, methodology, and the academic
 * disclaimer that structural graph connectivity is not evidence of criminal activity.
 */
@Service
public class ReportService {

    private static final Set<String> VALID_TYPES = Set.of(
            "DATASET_PROFILE", "ALGORITHM_ANALYSIS", "BENCHMARK_REPORT", "INCREMENTAL_STUDY", "COMPREHENSIVE"
    );
    private static final Set<String> VALID_FORMATS = Set.of("MARKDOWN", "JSON", "CSV", "HTML");

    private final ReportExportRepository reportRepository;
    private final DatasetService datasetService;
    private final ExperimentRepository experimentRepository;
    private final AnalyticsService analyticsService;
    private final BenchmarkService benchmarkService;
    private final ObjectMapper objectMapper;

    public ReportService(
            ReportExportRepository reportRepository,
            DatasetService datasetService,
            ExperimentRepository experimentRepository,
            AnalyticsService analyticsService,
            BenchmarkService benchmarkService,
            ObjectMapper objectMapper
    ) {
        this.reportRepository = reportRepository;
        this.datasetService = datasetService;
        this.experimentRepository = experimentRepository;
        this.analyticsService = analyticsService;
        this.benchmarkService = benchmarkService;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public ReportDtos.ReportDetailDto generateReport(ReportDtos.GenerateReportRequest req) {
        String reportType = req.reportType().trim().toUpperCase(Locale.ROOT);
        String format = req.format().trim().toUpperCase(Locale.ROOT);
        if (!VALID_TYPES.contains(reportType)) {
            throw new ApiExceptions.BadRequestException("Invalid reportType '" + req.reportType() + "'. Allowed: " + VALID_TYPES);
        }
        if (!VALID_FORMATS.contains(format)) {
            throw new ApiExceptions.BadRequestException("Invalid format '" + req.format() + "'. Allowed: " + VALID_FORMATS);
        }

        DatasetEntity dataset = req.datasetId() != null ? datasetService.requireDataset(req.datasetId()) : null;
        ExperimentEntity experiment = req.experimentId() != null
                ? experimentRepository.findById(req.experimentId())
                .orElseThrow(() -> new ApiExceptions.ResourceNotFoundException("Experiment not found: " + req.experimentId()))
                : null;
        if (dataset == null && experiment != null) {
            dataset = experiment.getDataset();
        }

        String title = (req.title() != null && !req.title().isBlank())
                ? req.title().trim()
                : "Fraud-Ring Analytical Report — " + reportType + (dataset != null ? " (" + dataset.getName() + ")" : "");

        DatasetDtos.DatasetDetailResponse dsDetail = dataset != null ? datasetService.getDataset(dataset.getId()) : null;
        Map<String, Object> compAnalytics = dataset != null ? analyticsService.getDatasetComponentAnalytics(dataset.getId()) : null;
        BenchmarkDtos.BenchmarkResultsResponse benchResults = experiment != null ? benchmarkService.getResults(experiment.getId()) : null;
        Map<String, Object> overview = analyticsService.getOverview();

        String payload = switch (format) {
            case "MARKDOWN" -> renderMarkdown(title, reportType, dsDetail, compAnalytics, benchResults, overview);
            case "HTML" -> renderHtml(title, renderMarkdown(title, reportType, dsDetail, compAnalytics, benchResults, overview));
            case "CSV" -> experiment != null
                    ? benchmarkService.exportCsv(experiment.getId())
                    : renderDatasetSummaryCsv(dsDetail, compAnalytics);
            case "JSON" -> renderJson(title, reportType, dsDetail, compAnalytics, benchResults, overview);
            default -> throw new ApiExceptions.BadRequestException("Unsupported format: " + format);
        };

        String sha256 = sha256(payload);
        ReportExportEntity entity = new ReportExportEntity();
        entity.setTitle(title);
        entity.setReportType(reportType);
        entity.setDataset(dataset);
        entity.setExperiment(experiment);
        entity.setFormat(format);
        entity.setContentPayload(payload);
        entity.setChecksumSha256(sha256);
        entity = reportRepository.saveAndFlush(entity);

        return toDetail(entity);
    }

    @Transactional(readOnly = true)
    public Page<ReportDtos.ReportSummaryDto> listReports(Pageable pageable) {
        return reportRepository.findAllByOrderByCreatedAtDesc(pageable).map(this::toSummary);
    }

    @Transactional(readOnly = true)
    public ReportDtos.ReportDetailDto getReport(UUID reportId) {
        ReportExportEntity entity = reportRepository.findById(reportId)
                .orElseThrow(() -> new ApiExceptions.ResourceNotFoundException("Report not found: " + reportId));
        return toDetail(entity);
    }

    private String renderMarkdown(
            String title,
            String reportType,
            DatasetDtos.DatasetDetailResponse ds,
            Map<String, Object> compAnalytics,
            BenchmarkDtos.BenchmarkResultsResponse bench,
            Map<String, Object> overview
    ) {
        StringBuilder md = new StringBuilder();
        md.append("# ").append(title).append("\n\n");
        md.append("- **Report Type:** `").append(reportType).append("`\n");
        md.append("- **Generated At:** ").append(Instant.now()).append("\n\n");
        md.append("> **Academic & Investigative Principle:** ").append(DatasetService.EPISTEMIC_NOTICE).append("\n\n");

        if (ds != null) {
            md.append("## 1. Dataset Provenance & Structural Profile\n\n");
            md.append("| Field | Value |\n| :--- | :--- |\n");
            md.append("| Dataset Name | ").append(ds.name()).append(" |\n");
            md.append("| Origin Category | `").append(ds.originCategory()).append("` |\n");
            md.append("| Semantic Graph Profile | `").append(ds.graphProfile()).append("` |\n");
            md.append("| Source Directionality | `").append(ds.directionality()).append("` |\n");
            md.append("| Undirected Analysis Mode | `").append(ds.projectionModeForUndirectedAnalysis()).append("` |\n");
            md.append("| Publisher / Source | ").append(ds.publisher()).append(" — ").append(ds.originalSource()).append(" |\n");
            md.append("| Licence | ").append(ds.licence()).append(" |\n");
            md.append("| Vertices (|V|) | ").append(ds.nodeCount()).append(" |\n");
            md.append("| Persisted Edges (|E|) | ").append(ds.edgeCount()).append(" |\n");
            md.append("| Isolated Vertices | ").append(ds.isolatedNodeCount()).append(" |\n");
            md.append("| Duplicates Detected | ").append(ds.duplicateCount()).append(" |\n");
            md.append("| Invalid Records Rejected | ").append(ds.invalidRecordCount()).append(" |\n\n");
            md.append("**Transformation Description:** ").append(ds.transformationDescription()).append("\n\n");
        }

        if (compAnalytics != null) {
            md.append("## 2. Connectivity & Component Analysis\n\n");
            md.append("- **Average Degree:** ").append(String.format(Locale.US, "%.4f", ((Number) compAnalytics.get("avgDegree")).doubleValue())).append("\n");
            md.append("- **Max Degree:** ").append(compAnalytics.get("maxDegree")).append("\n");
            md.append("- **Undirected Density:** ").append(String.format(Locale.US, "%.6f", ((Number) compAnalytics.get("undirectedDensity")).doubleValue())).append("\n");
            md.append("- **Isolated Vertex Ratio:** ").append(String.format(Locale.US, "%.2f%%", ((Number) compAnalytics.get("isolatedNodeRatio")).doubleValue() * 100.0)).append("\n");
            if (compAnalytics.get("componentCount") != null) {
                md.append("- **Verified Connected Components:** ").append(compAnalytics.get("componentCount")).append("\n");
                md.append("- **Largest Component Size:** ").append(compAnalytics.get("largestComponentSize"))
                        .append(" (").append(String.format(Locale.US, "%.2f%%", ((Number) compAnalytics.get("largestComponentShare")).doubleValue() * 100.0))
                        .append(" of all vertices)\n");
            }
            md.append("\n");
        }

        if (bench != null) {
            md.append("## 3. Empirical Algorithm & Benchmark Evidence\n\n");
            md.append("- **Experiment ID:** `").append(bench.experimentId()).append("`\n");
            md.append("- **Status:** `").append(bench.status()).append("` | **Correctness Verified:** `").append(bench.correctnessVerified()).append("`\n");
            md.append("- **DB Load Time:** ").append(bench.dbLoadTimeNs()).append(" ns | **Graph Build Time:** ").append(bench.graphBuildTimeNs()).append(" ns\n");
            if (bench.environmentMetadata() != null) {
                md.append("- **Environment:** `").append(bench.environmentMetadata().get("environmentTarget"))
                        .append("` / Java ").append(bench.environmentMetadata().get("javaVersion"))
                        .append(" / ").append(bench.environmentMetadata().get("osName")).append("\n");
            }
            md.append("\n| Algorithm | Measured Runs | Median (ns) | IQR (ns) | Min (ns) | Max (ns) | Median Allocated (B) | Method | Correct |\n");
            md.append("| :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :---: |\n");
            for (var s : bench.summaries()) {
                md.append("| ").append(s.algorithm())
                        .append(" | ").append(s.measuredCount())
                        .append(" | ").append(String.format(Locale.US, "%.1f", s.medianTimeNs()))
                        .append(" | ").append(String.format(Locale.US, "%.1f", s.iqrTimeNs()))
                        .append(" | ").append(s.minTimeNs())
                        .append(" | ").append(s.maxTimeNs())
                        .append(" | ").append(s.medianAllocatedBytes() != null ? String.format(Locale.US, "%.0f", s.medianAllocatedBytes()) : "N/A")
                        .append(" | ").append(s.memoryMeasurementMethod())
                        .append(" | ").append(s.allCorrect() ? "PASS" : "FAIL")
                        .append(" |\n");
            }
            md.append("\n");
        }

        md.append("## 4. Platform Summary Context\n\n");
        md.append("- Ready Datasets: ").append(overview.get("totalDatasets"))
                .append(" | Total Persisted Vertices: ").append(overview.get("totalVertices"))
                .append(" | Total Persisted Edges: ").append(overview.get("totalEdges")).append("\n");
        return md.toString();
    }

    private String renderHtml(String title, String markdownBody) {
        String escaped = markdownBody.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
        return """
                <!DOCTYPE html>
                <html lang="en">
                <head>
                  <meta charset="UTF-8"/>
                  <title>%s</title>
                  <style>
                    body { background: #0A0C10; color: #F1F5F9; font-family: Inter, system-ui, sans-serif; margin: 2rem auto; max-width: 960px; padding: 0 1rem; line-height: 1.6; }
                    pre { background: #101318; border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; padding: 1.5rem; white-space: pre-wrap; font-family: 'JetBrains Mono', monospace; font-size: 13px; }
                  </style>
                </head>
                <body>
                  <pre>%s</pre>
                </body>
                </html>
                """.formatted(title.replace("<", "&lt;"), escaped);
    }

    private String renderDatasetSummaryCsv(DatasetDtos.DatasetDetailResponse ds, Map<String, Object> comp) {
        StringBuilder sb = new StringBuilder();
        sb.append("metric,value\n");
        sb.append("epistemic_notice,\"").append(DatasetService.EPISTEMIC_NOTICE).append("\"\n");
        if (ds != null) {
            sb.append("dataset_id,").append(ds.id()).append('\n');
            sb.append("dataset_name,\"").append(ds.name().replace("\"", "\"\"")).append("\"\n");
            sb.append("origin_category,").append(ds.originCategory()).append('\n');
            sb.append("graph_profile,").append(ds.graphProfile()).append('\n');
            sb.append("directionality,").append(ds.directionality()).append('\n');
            sb.append("vertex_count,").append(ds.nodeCount()).append('\n');
            sb.append("edge_count,").append(ds.edgeCount()).append('\n');
            sb.append("isolated_node_count,").append(ds.isolatedNodeCount()).append('\n');
        }
        if (comp != null && comp.get("componentCount") != null) {
            sb.append("component_count,").append(comp.get("componentCount")).append('\n');
            sb.append("largest_component_size,").append(comp.get("largestComponentSize")).append('\n');
            sb.append("undirected_density,").append(comp.get("undirectedDensity")).append('\n');
        }
        return sb.toString();
    }

    private String renderJson(
            String title,
            String reportType,
            DatasetDtos.DatasetDetailResponse ds,
            Map<String, Object> compAnalytics,
            BenchmarkDtos.BenchmarkResultsResponse bench,
            Map<String, Object> overview
    ) {
        Map<String, Object> doc = new LinkedHashMap<>();
        doc.put("title", title);
        doc.put("reportType", reportType);
        doc.put("generatedAt", Instant.now().toString());
        doc.put("epistemicNotice", DatasetService.EPISTEMIC_NOTICE);
        doc.put("dataset", ds);
        doc.put("componentAnalytics", compAnalytics);
        doc.put("benchmarkResults", bench);
        doc.put("platformOverview", overview);
        try {
            return objectMapper.writerWithDefaultPrettyPrinter().writeValueAsString(doc);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to serialize JSON report", ex);
        }
    }

    private static String sha256(String content) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(md.digest(content.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private ReportDtos.ReportSummaryDto toSummary(ReportExportEntity e) {
        return new ReportDtos.ReportSummaryDto(
                e.getId(), e.getTitle(), e.getReportType(),
                e.getDataset() != null ? e.getDataset().getId() : null,
                e.getExperiment() != null ? e.getExperiment().getId() : null,
                e.getFormat(), e.getChecksumSha256(), e.getCreatedAt()
        );
    }

    private ReportDtos.ReportDetailDto toDetail(ReportExportEntity e) {
        return new ReportDtos.ReportDetailDto(
                e.getId(), e.getTitle(), e.getReportType(),
                e.getDataset() != null ? e.getDataset().getId() : null,
                e.getExperiment() != null ? e.getExperiment().getId() : null,
                e.getFormat(), e.getContentPayload(), e.getChecksumSha256(), e.getCreatedAt()
        );
    }
}
