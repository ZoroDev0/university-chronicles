package com.chopper.service;

import com.chopper.TestData;
import com.chopper.client.MlServiceClient;
import com.chopper.config.ChopperProperties;
import com.chopper.dto.PredictionDtos.PredictionRequest;
import com.chopper.dto.PredictionDtos.PredictionResponse;
import com.chopper.entity.PredictionRecord;
import com.chopper.exception.Exceptions.MlServiceUnavailableException;
import com.chopper.repository.PredictionRecordRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import tools.jackson.databind.json.JsonMapper;

import java.time.Duration;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class PredictionServiceTest {

    private static ChopperProperties props(boolean history, boolean storeInputs) {
        return new ChopperProperties(
                new ChopperProperties.MlService("http://ml", Duration.ofSeconds(1), Duration.ofSeconds(1)),
                new ChopperProperties.Predictions(history, storeInputs),
                new ChopperProperties.Sync(false, 1, Duration.ofSeconds(1)),
                new ChopperProperties.Security("admin", "pw"),
                List.of(), "Notice: test disclaimer");
    }

    private final MlServiceClient ml = mock(MlServiceClient.class);
    private final PredictionRecordRepository repo = mock(PredictionRecordRepository.class);

    private PredictionService service(boolean history, boolean storeInputs) {
        when(ml.predict(any())).thenReturn(TestData.mlPrediction());
        when(repo.save(any())).thenAnswer(inv -> inv.getArgument(0));
        return new PredictionService(ml, repo, props(history, storeInputs), JsonMapper.builder().build());
    }

    @Test
    void persistsPredictionWithoutRawInputsByDefault() {
        PredictionResponse r = service(true, false).predict(new PredictionRequest("random_forest", TestData.patient(), null));
        assertThat(r.predictedClass()).isEqualTo(1);
        assertThat(r.disclaimer()).isEqualTo("Notice: test disclaimer");
        assertThat(r.explanation().contributions()).hasSize(4);
        ArgumentCaptor<PredictionRecord> cap = ArgumentCaptor.forClass(PredictionRecord.class);
        verify(repo).save(cap.capture());
        assertThat(cap.getValue().getInputFeatures()).isNull();
        assertThat(cap.getValue().getTopFeatures()).contains("Glucose").contains("BMI").contains("Age").doesNotContain("Pregnancies");
    }

    @Test
    void storesInputsOnlyWhenEnabled() {
        service(true, true).predict(new PredictionRequest(null, TestData.patient(), 3));
        ArgumentCaptor<PredictionRecord> cap = ArgumentCaptor.forClass(PredictionRecord.class);
        verify(repo).save(cap.capture());
        assertThat(cap.getValue().getInputFeatures()).contains("\"Glucose\":138.0");
    }

    @Test
    void noPersistenceWhenHistoryDisabled() {
        PredictionResponse r = service(false, false).predict(new PredictionRequest(null, TestData.patient(), 8));
        assertThat(r.recordId()).isNull();
        verify(repo, never()).save(any());
    }

    @Test
    void defaultTopKIsEight() {
        service(false, false).predict(new PredictionRequest(null, TestData.patient(), null));
        verify(ml).predict(argThat(req -> req.topK() == 8));
    }

    @Test
    void mlFailurePropagatesAndNothingIsStored() {
        when(ml.predict(any())).thenThrow(new MlServiceUnavailableException("down", null));
        PredictionService s = new PredictionService(ml, repo, props(true, false), JsonMapper.builder().build());
        assertThatThrownBy(() -> s.predict(new PredictionRequest(null, TestData.patient(), 8)))
                .isInstanceOf(MlServiceUnavailableException.class);
        verify(repo, never()).save(any());
    }
}
