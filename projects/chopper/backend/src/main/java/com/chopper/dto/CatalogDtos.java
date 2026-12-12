package com.chopper.dto;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

/** Read models for persisted model metadata, experiments and system status. */
public final class CatalogDtos {

    private CatalogDtos() {
    }

    public record MetricDto(String split, String metric, double value, Double std) {
    }

    public record ModelSummaryDto(String name, String displayName, boolean mandatory, String explainerKind, String notebook,
                                  String version, OffsetDateTime trainedAt, Double decisionThreshold, String calibrationMethod,
                                  String trainingDatasetId, Integer randomSeed, boolean defaultModel,
                                  String hyperparameters, String dependencies, OffsetDateTime syncedAt,
                                  List<MetricDto> metrics) {
    }

    public record ExperimentDto(String key, String title, boolean available, List<String> findings, OffsetDateTime syncedAt) {
    }

    public record SyncResult(int models, int metrics, int experiments, boolean datasetSynced, String defaultModel,
                             OffsetDateTime syncedAt) {
    }

    public record SystemStatus(String backend, String mlService, Object mlHealth, String database, long modelsInDatabase,
                               long predictionsStored, boolean predictionHistoryEnabled, boolean storeInputs,
                               Map<String, Long> predictionsByModel, String disclaimer) {
    }
}
