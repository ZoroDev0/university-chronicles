package com.chopper.controller;

import com.chopper.dto.CatalogDtos.ExperimentDto;
import com.chopper.dto.CatalogDtos.ModelSummaryDto;
import com.chopper.dto.CatalogDtos.SystemStatus;
import com.chopper.service.InsightsService;
import com.chopper.service.ModelCatalogService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.constraints.Pattern;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;

import java.time.Duration;
import java.util.List;

/** Models, explainability, dataset, experiments and system status. */
@RestController
@RequestMapping("/api")
@Validated
@Tag(name = "Insights", description = "Model metadata, metrics, explainability, dataset and experiment results")
public class InsightsController {

    private static final String KEY = "^[a-z_]{1,64}$";
    private final ModelCatalogService catalog;
    private final InsightsService insights;

    public InsightsController(ModelCatalogService catalog, InsightsService insights) {
        this.catalog = catalog;
        this.insights = insights;
    }

    @GetMapping("/models")
    @Operation(summary = "Model catalog persisted in PostgreSQL (synced from the ML service)")
    public List<ModelSummaryDto> models() {
        return catalog.listModels();
    }

    @GetMapping("/models/compare")
    @Operation(summary = "Comparison results and documented model selection (notebook 08)")
    public JsonNode compare() {
        return insights.compare();
    }

    @GetMapping("/models/{name}")
    public ModelSummaryDto model(@PathVariable @Pattern(regexp = KEY) String name) {
        return catalog.getModel(name);
    }

    @GetMapping("/models/{name}/metrics")
    @Operation(summary = "Full evaluation results of one model (CV, OOF, test, calibration, overfitting)")
    public JsonNode metrics(@PathVariable @Pattern(regexp = KEY) String name) {
        return insights.modelMetrics(name);
    }

    @GetMapping("/explain/{name}")
    @Operation(summary = "Global and local SHAP/LIME explanations for a model")
    public JsonNode explain(@PathVariable @Pattern(regexp = KEY) String name) {
        return insights.explain(name);
    }

    @GetMapping("/dataset/summary")
    public JsonNode datasetSummary() {
        return insights.datasetSummary();
    }

    @GetMapping("/dataset/graphs")
    @Operation(summary = "The 12 mandatory graphs with observations, plus additional graphs (URLs under /api/graphs)")
    public JsonNode datasetGraphs() {
        return insights.datasetGraphs();
    }

    @GetMapping("/graphs/**")
    @Operation(summary = "Proxy a PNG graph from the ML service (path-validated)")
    public ResponseEntity<byte[]> graph(HttpServletRequest request) {
        String path = request.getRequestURI().substring(request.getContextPath().length() + "/api/graphs/".length());
        return ResponseEntity.ok().contentType(MediaType.IMAGE_PNG)
                .cacheControl(CacheControl.maxAge(Duration.ofHours(1)))
                .body(insights.graph(path));
    }

    @GetMapping("/experiments")
    @Operation(summary = "Experiment findings persisted in PostgreSQL")
    public List<ExperimentDto> experiments() {
        return catalog.listExperiments();
    }

    @GetMapping("/experiments/{key}")
    @Operation(summary = "Full results of one experiment")
    public JsonNode experiment(@PathVariable @Pattern(regexp = KEY) String key) {
        return insights.experiment(key);
    }

    @GetMapping("/system/status")
    public SystemStatus status() {
        return insights.status();
    }
}
