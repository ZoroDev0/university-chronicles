package com.chopper.controller;

import com.chopper.dto.CatalogDtos.SyncResult;
import com.chopper.service.ModelCatalogService;
import com.chopper.service.PredictionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@Tag(name = "Admin", description = "Protected with HTTP Basic (ROLE_ADMIN)")
@SecurityRequirement(name = "basicAuth")
public class AdminController {

    private final ModelCatalogService catalog;
    private final PredictionService predictions;

    public AdminController(ModelCatalogService catalog, PredictionService predictions) {
        this.catalog = catalog;
        this.predictions = predictions;
    }

    @PostMapping("/sync")
    @Operation(summary = "Re-sync model metadata, metrics, dataset metadata and experiments from the ML service")
    public SyncResult sync() {
        return catalog.syncFromMlService();
    }

    @DeleteMapping("/predictions")
    @Operation(summary = "Delete the stored prediction history")
    public Map<String, Long> deletePredictions() {
        return Map.of("deleted", predictions.deleteAll());
    }
}
