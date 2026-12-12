package com.chopper.repository;

import com.chopper.TestcontainersConfiguration;
import com.chopper.entity.MlModel;
import com.chopper.entity.ModelMetric;
import com.chopper.entity.ModelVersion;
import com.chopper.entity.PredictionRecord;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Runs against a real PostgreSQL (Testcontainers) with the Flyway schema from database/migrations. */
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(TestcontainersConfiguration.class)
class RepositoryTest {

    @Autowired
    PredictionRecordRepository predictions;
    @Autowired
    MlModelRepository models;
    @Autowired
    ModelVersionRepository versions;
    @Autowired
    JdbcTemplate jdbc;

    @Test
    void flywaySchemaIsApplied() {
        Integer n = jdbc.queryForObject("select count(*) from flyway_schema_history where success", Integer.class);
        assertThat(n).isGreaterThanOrEqualTo(1);
    }

    @Test
    void predictionRecordsRoundTripWithJsonb() {
        PredictionRecord r = new PredictionRecord("random_forest", "1.0.0", 1, 0.62, 0.24);
        r.setTopFeatures("[{\"feature\":\"Glucose\",\"shap_value\":0.18}]");
        predictions.saveAndFlush(r);
        predictions.saveAndFlush(new PredictionRecord("knn", "1.0.0", 0, 0.1, 0.25));
        var page = predictions.findAllByOrderByCreatedAtDesc(PageRequest.of(0, 10));
        assertThat(page.getTotalElements()).isEqualTo(2);
        String type = jdbc.queryForObject("select jsonb_typeof(top_features) from prediction_record where model_name='random_forest'", String.class);
        assertThat(type).isEqualTo("array");
        assertThat(predictions.countByModel()).extracting(PredictionRecordRepository.ModelCount::getModelName)
                .containsExactlyInAnyOrder("random_forest", "knn");
        assertThat(predictions.countByPredictedClass((short) 1)).isEqualTo(1);
    }

    @Test
    void databaseConstraintsRejectInvalidProbability() {
        assertThatThrownBy(() -> predictions.saveAndFlush(new PredictionRecord("knn", "1.0.0", 1, 1.5, 0.5)))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void modelVersionWithMetricsCascades() {
        MlModel m = new MlModel("svm");
        m.setDisplayName("Support Vector Machine");
        m.setExplainerKind("kernel");
        models.save(m);
        ModelVersion v = new ModelVersion(m, "1.0.0");
        v.setDecisionThreshold(0.24);
        v.setCalibrationMethod("sigmoid");
        v.setTrainingDatasetId("pima");
        v.setRandomSeed(42);
        v.setHyperparameters("{\"C\":1.0}");
        v.replaceMetrics(List.of(new ModelMetric(v, "cv", "roc_auc", 0.848, 0.03), new ModelMetric(v, "test", "recall", 0.87, null)));
        m.getVersions().add(v);
        versions.saveAndFlush(v);
        assertThat(versions.findByModelAndVersion(m, "1.0.0")).get()
                .satisfies(x -> assertThat(x.getMetrics()).hasSize(2));
        assertThat(models.findByName("svm")).isPresent();
    }
}
