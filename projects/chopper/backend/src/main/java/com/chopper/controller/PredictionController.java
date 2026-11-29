package com.chopper.controller;

import com.chopper.dto.PredictionDtos.*;
import com.chopper.service.PredictionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.data.domain.Page;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/predictions")
@Validated
@Tag(name = "Predictions", description = "Diabetes classification via the trained models (educational use only)")
public class PredictionController {

    private final PredictionService predictions;

    public PredictionController(PredictionService predictions) {
        this.predictions = predictions;
    }

    @PostMapping
    @Operation(summary = "Predict for one patient with a trained model and return SHAP contributions")
    public PredictionResponse predict(@Valid @RequestBody PredictionRequest request) {
        return predictions.predict(request);
    }

    @PostMapping("/batch")
    @Operation(summary = "Predict for up to 500 patients")
    public BatchPredictionResponse batch(@Valid @RequestBody BatchPredictionRequest request) {
        return predictions.predictBatch(request);
    }

    @GetMapping
    @Operation(summary = "Prediction history (newest first), if history is enabled")
    public Page<PredictionHistoryItem> history(@RequestParam(defaultValue = "0") @Min(0) int page,
                                               @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return predictions.history(page, size);
    }

    @GetMapping("/{id}")
    public PredictionHistoryItem get(@PathVariable long id) {
        return predictions.get(id);
    }
}
