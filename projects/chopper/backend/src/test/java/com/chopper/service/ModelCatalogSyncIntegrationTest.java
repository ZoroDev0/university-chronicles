package com.chopper.service;

import com.chopper.TestcontainersConfiguration;
import com.chopper.client.MlServiceClient;
import com.chopper.dto.CatalogDtos.ModelSummaryDto;
import com.chopper.dto.CatalogDtos.SyncResult;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

/** Full application context + PostgreSQL: sync from (mocked) ML service into the database and read back. */
@SpringBootTest(properties = "chopper.sync.on-startup=false")
@Import(TestcontainersConfiguration.class)
class ModelCatalogSyncIntegrationTest {

    @Autowired
    ModelCatalogService catalog;
    @MockitoBean
    MlServiceClient ml;

    private static JsonNode json(String s) {
        return JsonMapper.builder().build().readTree(s);
    }

    @Test
    void syncPersistsModelsMetricsExperimentsAndDataset() {
        when(ml.models()).thenReturn(json("""
                {"default_model":"random_forest","models":[
                 {"model_name":"random_forest","display_name":"Random Forest","mandatory":true,"available":true,
                  "model_version":"1.0.0","decision_threshold":0.24,"calibration_method":"raw","explainer_kind":"tree",
                  "hyperparameters":{"n_estimators":300},"trained_at":"2026-11-27T10:00:00+00:00",
                  "training_dataset_id":"pima-indians-diabetes-v1-768","random_seed":42,"notebook":"05_random_forest.ipynb",
                  "dependencies":{"sklearn":"1.6.1"},
                  "metrics":{"cv":{"roc_auc":{"mean":0.841,"std":0.03}},
                             "validation_oof":{"recall":0.86,"threshold":0.24},
                             "test":{"roc_auc":0.808,"recall":0.87,"tp":47},
                             "test_at_default_0.5":{"roc_auc":0.808,"recall":0.6}}},
                 {"model_name":"svm","available":false}]}"""));
        when(ml.experiments()).thenReturn(json("""
                {"experiments":[{"key":"robustness","title":"Experiment C","available":true,"findings":["f1","f2"]}]}"""));
        when(ml.datasetSummary()).thenReturn(json("""
                {"dataset_id":"pima-indians-diabetes-v1-768","name":"Pima","rows":768,"columns":9,"prevalence":0.349,
                 "class_counts":{"0":500,"1":268},"sha256":"27939f6c904b6c58a3ae9fe48a50cefadd42b46ce92ebad9cb4114334b28ee66"}"""));

        SyncResult r = catalog.syncFromMlService();
        assertThat(r.models()).isEqualTo(1);
        assertThat(r.defaultModel()).isEqualTo("random_forest");
        assertThat(r.datasetSynced()).isTrue();

        ModelSummaryDto m = catalog.getModel("random_forest");
        assertThat(m.defaultModel()).isTrue();
        assertThat(m.decisionThreshold()).isEqualTo(0.24);
        assertThat(m.metrics()).anySatisfy(x -> {
            assertThat(x.split()).isEqualTo("cv");
            assertThat(x.value()).isEqualTo(0.841);
        });
        assertThat(m.metrics()).anySatisfy(x -> assertThat(x.split()).isEqualTo("test_default"));
        assertThat(catalog.listExperiments()).singleElement().satisfies(e -> assertThat(e.findings()).containsExactly("f1", "f2"));

        // idempotent re-sync updates in place
        catalog.syncFromMlService();
        assertThat(catalog.listModels()).hasSize(1);
        assertThat(catalog.listExperiments()).hasSize(1);
    }
}
