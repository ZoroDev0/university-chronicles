package com.fraudring.api.dataset.controller;

import com.fraudring.api.common.ApiExceptions;
import com.fraudring.api.common.ApiResponse;
import com.fraudring.api.common.PagedApiResponse;
import com.fraudring.api.common.RequestIdFilter;
import com.fraudring.api.dataset.dto.DatasetDtos;
import com.fraudring.api.dataset.model.DatasetOriginCategory;
import com.fraudring.api.dataset.model.DatasetStatus;
import com.fraudring.api.dataset.model.GraphProfile;
import com.fraudring.api.dataset.service.DatasetService;
import com.fraudring.api.ingestion.dto.IngestionDtos;
import com.fraudring.api.ingestion.service.DatasetIngestionService;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/datasets")
public class DatasetController {

    private final DatasetService datasetService;
    private final DatasetIngestionService ingestionService;

    public DatasetController(DatasetService datasetService, DatasetIngestionService ingestionService) {
        this.datasetService = datasetService;
        this.ingestionService = ingestionService;
    }

    @GetMapping
    public PagedApiResponse<DatasetDtos.DatasetSummaryResponse> listDatasets(
            @RequestParam(required = false) DatasetOriginCategory originCategory,
            @RequestParam(required = false) GraphProfile graphProfile,
            @RequestParam(required = false) DatasetStatus status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size,
            @RequestParam(defaultValue = "createdAt,desc") String sort
    ) {
        int safeSize = Math.max(1, Math.min(size, 100));
        int safePage = Math.max(0, page);
        return PagedApiResponse.from(
                datasetService.listDatasets(originCategory, graphProfile, status, search,
                        PageRequest.of(safePage, safeSize, parseDatasetSort(sort))),
                RequestIdFilter.currentRequestId()
        );
    }

    /** Whitelisted sortable columns; unknown properties are rejected with HTTP 400. */
    private static final Set<String> SORTABLE = Set.of("createdAt", "name", "nodeCount", "edgeCount", "status");

    static Sort parseDatasetSort(String sort) {
        String[] parts = (sort == null || sort.isBlank() ? "createdAt,desc" : sort).split(",");
        String property = parts[0].trim();
        if (!SORTABLE.contains(property)) {
            throw new ApiExceptions.BadRequestException("Unsupported sort property '" + property + "'. Allowed: " + SORTABLE);
        }
        Sort.Direction direction = parts.length > 1 && "asc".equalsIgnoreCase(parts[1].trim())
                ? Sort.Direction.ASC : Sort.Direction.DESC;
        // Secondary key keeps pagination stable when primary values tie.
        return Sort.by(direction, property).and(Sort.by(Sort.Direction.DESC, "createdAt")).and(Sort.by("id"));
    }

    @GetMapping("/{datasetId}")
    public ApiResponse<DatasetDtos.DatasetDetailResponse> getDataset(@PathVariable UUID datasetId) {
        return ApiResponse.of(datasetService.getDataset(datasetId), RequestIdFilter.currentRequestId());
    }

    @PatchMapping("/{datasetId}")
    public ApiResponse<DatasetDtos.DatasetDetailResponse> updateDataset(
            @PathVariable UUID datasetId,
            @Valid @RequestBody DatasetDtos.UpdateDatasetRequest request
    ) {
        return ApiResponse.of(datasetService.updateDataset(datasetId, request), RequestIdFilter.currentRequestId());
    }

    @DeleteMapping("/{datasetId}")
    public ResponseEntity<Void> deleteDataset(@PathVariable UUID datasetId) {
        datasetService.deleteDataset(datasetId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{datasetId}/statistics")
    public ApiResponse<DatasetDtos.DatasetStatisticsResponse> getStatistics(@PathVariable UUID datasetId) {
        return ApiResponse.of(datasetService.getStatistics(datasetId), RequestIdFilter.currentRequestId());
    }

    @GetMapping("/{datasetId}/quality-report")
    public ApiResponse<IngestionDtos.QualityReportResponse> getQualityReport(@PathVariable UUID datasetId) {
        return ApiResponse.of(ingestionService.getQualityReport(datasetId), RequestIdFilter.currentRequestId());
    }

    @GetMapping("/{datasetId}/imports")
    public ApiResponse<List<IngestionDtos.ImportStatusResponse>> listImportHistory(@PathVariable UUID datasetId) {
        return ApiResponse.of(ingestionService.listImportHistory(datasetId), RequestIdFilter.currentRequestId());
    }

    @GetMapping("/{datasetId}/preview")
    public ApiResponse<DatasetDtos.GraphPreviewResponse> previewGraph(
            @PathVariable UUID datasetId,
            @RequestParam(defaultValue = "50") int limit
    ) {
        return ApiResponse.of(datasetService.previewGraph(datasetId, limit), RequestIdFilter.currentRequestId());
    }

    @PostMapping("/generate")
    public ResponseEntity<ApiResponse<DatasetDtos.DatasetDetailResponse>> generateSynthetic(
            @Valid @RequestBody DatasetDtos.GenerateSyntheticDatasetRequest request
    ) {
        DatasetDtos.DatasetDetailResponse created = datasetService.generateSyntheticDataset(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.of(created, RequestIdFilter.currentRequestId()));
    }

    @PostMapping(value = "/imports/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<IngestionDtos.UploadInspectionResponse>> uploadImport(
            @RequestPart("file") MultipartFile file,
            @RequestParam(required = false) String format,
            @RequestParam(required = false) Boolean hasHeader,
            @RequestParam(required = false) String delimiter
    ) {
        IngestionDtos.UploadInspectionResponse resp = ingestionService.uploadAndInspect(file, format, hasHeader, delimiter);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.of(resp, RequestIdFilter.currentRequestId()));
    }

    @PostMapping("/imports/{importId}/validate")
    public ApiResponse<IngestionDtos.ValidationPreviewResponse> validateImport(
            @PathVariable UUID importId,
            @Valid @RequestBody IngestionDtos.ValidateImportRequest request
    ) {
        return ApiResponse.of(ingestionService.validateImport(importId, request), RequestIdFilter.currentRequestId());
    }

    @PostMapping("/imports/{importId}/commit")
    public ResponseEntity<ApiResponse<IngestionDtos.ImportStatusResponse>> commitImport(@PathVariable UUID importId) {
        IngestionDtos.ImportStatusResponse committed = ingestionService.commitImport(importId);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.of(committed, RequestIdFilter.currentRequestId()));
    }

    @GetMapping("/imports/{importId}/status")
    public ApiResponse<IngestionDtos.ImportStatusResponse> getImportStatus(@PathVariable UUID importId) {
        return ApiResponse.of(ingestionService.getImportStatus(importId), RequestIdFilter.currentRequestId());
    }

    @GetMapping("/imports/{importId}/errors")
    public PagedApiResponse<IngestionDtos.ImportErrorItem> getImportErrors(
            @PathVariable UUID importId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size
    ) {
        int safeSize = Math.max(1, Math.min(size, 200));
        int safePage = Math.max(0, page);
        return PagedApiResponse.from(
                ingestionService.listImportErrors(importId, PageRequest.of(safePage, safeSize)),
                RequestIdFilter.currentRequestId()
        );
    }
}
