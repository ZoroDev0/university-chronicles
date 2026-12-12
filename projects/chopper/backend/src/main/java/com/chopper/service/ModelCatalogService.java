package com.chopper.service;

import com.chopper.client.MlServiceClient;
import com.chopper.dto.CatalogDtos.*;
import com.chopper.entity.*;
import com.chopper.exception.Exceptions.NotFoundException;
import com.chopper.repository.DatasetMetadataRepository;
import com.chopper.repository.ExperimentRepository;
import com.chopper.repository.MlModelRepository;
import com.chopper.repository.ModelVersionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Synchronises model metadata, metrics, dataset metadata and experiment findings from the ML service
 * into PostgreSQL, and serves them from the database. Metrics are never hard-coded.
 */
@Service
public class ModelCatalogService {

    private static final Logger log = LoggerFactory.getLogger(ModelCatalogService.class);
    /** Metric splits copied from artifact metadata: (json key in metadata.metrics) -> stored split name. */
    private static final Map<String, String> SPLITS = Map.of(
            "validation_oof", "validation_oof", "test", "test", "test_at_default_0.5", "test_default");
    private static final List<String> METRIC_KEYS = List.of(
            "accuracy", "precision", "recall", "specificity", "f1", "roc_auc", "pr_auc", "brier", "threshold",
            "tp", "tn", "fp", "fn");

    private final MlServiceClient ml;
    private final MlModelRepository models;
    private final ModelVersionRepository versions;
    private final ExperimentRepository experiments;
    private final DatasetMetadataRepository datasets;

    public ModelCatalogService(MlServiceClient ml, MlModelRepository models, ModelVersionRepository versions,
                               ExperimentRepository experiments, DatasetMetadataRepository datasets) {
        this.ml = ml;
        this.models = models;
        this.versions = versions;
        this.experiments = experiments;
        this.datasets = datasets;
    }

    @Transactional
    public SyncResult syncFromMlService() {
        JsonNode catalog = ml.models();
        String defaultModel = catalog.path("default_model").asString(null);
        int nModels = 0, nMetrics = 0;
        for (JsonNode m : catalog.path("models")) {
            if (!m.path("available").asBoolean(false)) {
                continue;
            }
            String name = m.path("model_name").asString();
            MlModel model = models.findByName(name).orElseGet(() -> new MlModel(name));
            model.setDisplayName(m.path("display_name").asString());
            model.setMandatory(m.path("mandatory").asBoolean());
            model.setExplainerKind(m.path("explainer_kind").asString());
            model.setNotebook(m.path("notebook").asString(null));
            if (model.getId() == null) {
                models.save(model);
            }

            String ver = m.path("model_version").asString("1.0.0");
            ModelVersion mv = versions.findByModelAndVersion(model, ver).orElseGet(() -> {
                ModelVersion v = new ModelVersion(model, ver);
                model.getVersions().add(v);
                return v;
            });
            String trained = m.path("trained_at").asString(null);
            mv.setTrainedAt(trained == null ? null : OffsetDateTime.parse(trained));
            mv.setDecisionThreshold(m.path("decision_threshold").asDouble());
            mv.setCalibrationMethod(m.path("calibration_method").asString());
            mv.setTrainingDatasetId(m.path("training_dataset_id").asString());
            mv.setRandomSeed(m.path("random_seed").asInt());
            mv.setHyperparameters(m.path("hyperparameters").toString());
            mv.setDependencies(m.path("dependencies").toString());
            mv.setDefaultModel(name.equals(defaultModel));
            mv.setSyncedAt(OffsetDateTime.now());

            List<ModelMetric> metrics = new ArrayList<>();
            JsonNode md = m.path("metrics");
            md.path("cv").properties().forEach(e -> metrics.add(new ModelMetric(mv, "cv", e.getKey(),
                    e.getValue().path("mean").asDouble(), e.getValue().path("std").asDouble())));
            SPLITS.forEach((jsonKey, split) -> {
                JsonNode s = md.path(jsonKey);
                for (String k : METRIC_KEYS) {
                    if (s.has(k) && s.get(k).isNumber()) {
                        metrics.add(new ModelMetric(mv, split, k, s.get(k).asDouble(), null));
                    }
                }
            });
            mv.replaceMetrics(metrics);
            if (mv.getId() == null) {
                versions.save(mv);
            }
            nModels++;
            nMetrics += metrics.size();
        }
        int nExp = syncExperiments();
        boolean ds = syncDataset();
        log.info("Synced {} models, {} metrics, {} experiments from ML service (default model: {})", nModels, nMetrics, nExp, defaultModel);
        return new SyncResult(nModels, nMetrics, nExp, ds, defaultModel, OffsetDateTime.now());
    }

    private int syncExperiments() {
        int n = 0;
        for (JsonNode e : ml.experiments().path("experiments")) {
            String key = e.path("key").asString();
            Experiment exp = experiments.findByKey(key).orElseGet(() -> new Experiment(key));
            exp.setTitle(e.path("title").asString());
            exp.setAvailable(e.path("available").asBoolean());
            List<String> findings = new ArrayList<>();
            e.path("findings").forEach(f -> findings.add(f.asString()));
            exp.replaceFindings(findings);
            exp.setSyncedAt(OffsetDateTime.now());
            experiments.save(exp);
            n++;
        }
        return n;
    }

    private boolean syncDataset() {
        JsonNode d = ml.datasetSummary();
        String id = d.path("dataset_id").asString(null);
        if (id == null) {
            return false;
        }
        DatasetMetadata meta = datasets.findByDatasetId(id).orElseGet(() -> new DatasetMetadata(id));
        meta.setName(d.path("name").asString());
        meta.setSource(d.path("source").asString(null));
        meta.setSha256(d.path("sha256").asString(null));
        meta.setRowCount(d.path("rows").asInt());
        meta.setColumnCount(d.path("columns").asInt());
        meta.setPrevalence(d.path("prevalence").asDouble());
        meta.setClassCounts(d.path("class_counts").toString());
        meta.setSyncedAt(OffsetDateTime.now());
        datasets.save(meta);
        return true;
    }

    @Transactional(readOnly = true)
    public List<ModelSummaryDto> listModels() {
        return models.findAllByOrderByIdAsc().stream().map(ModelCatalogService::toDto).toList();
    }

    @Transactional(readOnly = true)
    public ModelSummaryDto getModel(String name) {
        return models.findByName(name).map(ModelCatalogService::toDto)
                .orElseThrow(() -> new NotFoundException("Model '" + name + "' is not in the catalog (run a sync)"));
    }

    @Transactional(readOnly = true)
    public List<ExperimentDto> listExperiments() {
        return experiments.findAllByOrderByIdAsc().stream()
                .map(e -> new ExperimentDto(e.getKey(), e.getTitle(), e.isAvailable(),
                        e.getResults().stream().map(ExperimentResult::getFinding).toList(), e.getSyncedAt()))
                .toList();
    }

    @Transactional(readOnly = true)
    public long modelCount() {
        return models.count();
    }

    private static ModelSummaryDto toDto(MlModel m) {
        ModelVersion v = m.getVersions().isEmpty() ? null : m.getVersions().get(0);
        List<MetricDto> metrics = v == null ? List.of() : v.getMetrics().stream()
                .map(x -> new MetricDto(x.getEvaluationSplit(), x.getMetricName(), x.getMetricValue(), x.getMetricStd()))
                .toList();
        return new ModelSummaryDto(m.getName(), m.getDisplayName(), m.isMandatory(), m.getExplainerKind(), m.getNotebook(),
                v == null ? null : v.getVersion(), v == null ? null : v.getTrainedAt(),
                v == null ? null : v.getDecisionThreshold(), v == null ? null : v.getCalibrationMethod(),
                v == null ? null : v.getTrainingDatasetId(), v == null ? null : v.getRandomSeed(),
                v != null && v.isDefaultModel(), v == null ? null : v.getHyperparameters(),
                v == null ? null : v.getDependencies(), v == null ? null : v.getSyncedAt(), metrics);
    }
}
