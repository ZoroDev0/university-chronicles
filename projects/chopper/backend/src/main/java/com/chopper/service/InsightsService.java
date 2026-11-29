package com.chopper.service;

import com.chopper.client.MlServiceClient;
import com.chopper.config.ChopperProperties;
import com.chopper.dto.CatalogDtos.SystemStatus;
import com.chopper.repository.PredictionRecordRepository;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;

import java.util.LinkedHashMap;
import java.util.Map;

/** Read-through access to research results held by the ML service (metrics, XAI, dataset, experiments). */
@Service
public class InsightsService {

    private final MlServiceClient ml;
    private final ModelCatalogService catalog;
    private final PredictionRecordRepository records;
    private final ChopperProperties props;

    public InsightsService(MlServiceClient ml, ModelCatalogService catalog, PredictionRecordRepository records, ChopperProperties props) {
        this.ml = ml;
        this.catalog = catalog;
        this.records = records;
        this.props = props;
    }

    public JsonNode modelMetrics(String model) { return ml.modelMetrics(model); }
    public JsonNode compare() { return ml.compare(); }
    public JsonNode explain(String model) { return ml.explain(model); }
    public JsonNode datasetSummary() { return ml.datasetSummary(); }
    public JsonNode datasetGraphs() { return ml.datasetGraphs(); }
    public JsonNode experiment(String key) { return ml.experiment(key); }
    public byte[] graph(String path) { return ml.graph(path); }

    public SystemStatus status() {
        String mlState;
        Object mlHealth;
        try {
            JsonNode h = ml.health();
            mlState = h.path("status").asString("UNKNOWN");
            mlHealth = h;
        } catch (RuntimeException e) {
            mlState = "DOWN";
            mlHealth = Map.of("error", e.getClass().getSimpleName());
        }
        String db;
        long models = 0, preds = 0;
        Map<String, Long> byModel = new LinkedHashMap<>();
        try {
            models = catalog.modelCount();
            preds = records.count();
            records.countByModel().forEach(c -> byModel.put(c.getModelName(), c.getTotal()));
            db = "UP";
        } catch (RuntimeException e) {
            db = "DOWN";
        }
        return new SystemStatus("UP", mlState, mlHealth, db, models, preds, props.predictions().historyEnabled(),
                props.predictions().storeInputs(), byModel, props.disclaimer());
    }
}
