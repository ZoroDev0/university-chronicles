package com.chopper.client;

import com.chopper.TestData;
import com.chopper.dto.PredictionDtos.MlPredictRequest;
import com.chopper.dto.PredictionDtos.MlPrediction;
import com.chopper.exception.Exceptions.MlNotFoundException;
import com.chopper.exception.Exceptions.MlServiceException;
import com.chopper.exception.Exceptions.MlServiceUnavailableException;
import com.chopper.exception.Exceptions.MlValidationException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.net.http.HttpClient;
import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

/** Integration of the HTTP client with the ML service contract (wire format, status mapping, timeouts). */
class MlServiceClientTest {

    MockRestServiceServer server;
    MlServiceClient client;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder().baseUrl("http://ml");
        server = MockRestServiceServer.bindTo(builder).build();
        client = new MlServiceClient(builder.build());
    }

    @Test
    void predictSendsPimaFeatureNamesAndParsesSnakeCaseResponse() {
        server.expect(requestTo("http://ml/api/v1/predict"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(jsonPath("$.features.Glucose").value(138.0))
                .andExpect(jsonPath("$.features.DiabetesPedigreeFunction").value(0.127))
                .andExpect(jsonPath("$.top_k").value(8))
                .andExpect(jsonPath("$.model").value("random_forest"))
                .andRespond(withSuccess(TestData.ML_PREDICTION_JSON, MediaType.APPLICATION_JSON));
        MlPrediction p = client.predict(new MlPredictRequest("random_forest", TestData.patient(), 8));
        assertThat(p.predictedClass()).isEqualTo(1);
        assertThat(p.probability()).isEqualTo(0.62);
        assertThat(p.featuresTreatedAsMissing()).containsExactly("Insulin");
        assertThat(p.explanation().contributions().get(0).shapValue()).isEqualTo(0.18);
        server.verify();
    }

    @Test
    void validationErrorIsTranslated() {
        server.expect(requestTo("http://ml/api/v1/predict"))
                .andRespond(withStatus(HttpStatus.UNPROCESSABLE_CONTENT).body("{\"detail\":\"Glucose out of range\"}").contentType(MediaType.APPLICATION_JSON));
        assertThatThrownBy(() -> client.predict(new MlPredictRequest(null, TestData.patient(), 8)))
                .isInstanceOf(MlValidationException.class)
                .satisfies(e -> assertThat(((MlValidationException) e).getMlDetail()).contains("Glucose out of range"));
    }

    @Test
    void serverErrorIsTranslated() {
        server.expect(requestTo("http://ml/api/v1/models/compare")).andRespond(withServerError());
        assertThatThrownBy(() -> client.compare()).isInstanceOf(MlServiceException.class);
    }

    @Test
    void notFoundIsTranslated() {
        server.expect(requestTo("http://ml/api/v1/experiments/unknown")).andRespond(withStatus(HttpStatus.NOT_FOUND));
        assertThatThrownBy(() -> client.experiment("unknown")).isInstanceOf(MlNotFoundException.class);
    }

    @Test
    void jsonEndpointsReturnTrees() {
        server.expect(requestTo("http://ml/health")).andRespond(withSuccess("{\"status\":\"UP\",\"models_loaded\":[\"knn\"]}", MediaType.APPLICATION_JSON));
        assertThat(client.health().path("status").asString()).isEqualTo("UP");
    }

    @Test
    void unsafeIdentifiersNeverReachTheNetwork() {
        assertThatThrownBy(() -> client.graph("../../etc/passwd")).isInstanceOf(MlNotFoundException.class);
        assertThatThrownBy(() -> client.graph("mandatory/x.svg")).isInstanceOf(MlNotFoundException.class);
        assertThatThrownBy(() -> client.explain("Robert'); DROP")).isInstanceOf(MlNotFoundException.class);
        server.verify();
    }

    @Test
    void unreachableServiceIsReportedAsUnavailable() {
        JdkClientHttpRequestFactory f = new JdkClientHttpRequestFactory(HttpClient.newBuilder().connectTimeout(Duration.ofMillis(500)).build());
        f.setReadTimeout(Duration.ofMillis(500));
        MlServiceClient down = new MlServiceClient(RestClient.builder().baseUrl("http://127.0.0.1:1").requestFactory(f).build());
        assertThatThrownBy(down::health).isInstanceOf(MlServiceUnavailableException.class);
    }
}
