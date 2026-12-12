package com.chopper.client;

import com.chopper.dto.PredictionDtos.MlBatchRequest;
import com.chopper.dto.PredictionDtos.MlBatchResponse;
import com.chopper.dto.PredictionDtos.MlPredictRequest;
import com.chopper.dto.PredictionDtos.MlPrediction;
import com.chopper.exception.Exceptions.MlNotFoundException;
import com.chopper.exception.Exceptions.MlServiceException;
import com.chopper.exception.Exceptions.MlServiceUnavailableException;
import com.chopper.exception.Exceptions.MlValidationException;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import tools.jackson.databind.JsonNode;

import java.nio.charset.StandardCharsets;
import java.util.function.Supplier;
import java.util.regex.Pattern;

/**
 * HTTP client for the Python FastAPI ML service. All calls translate transport and HTTP errors into
 * domain exceptions so controllers return clear problem responses when the ML service is down.
 */
@Component
public class MlServiceClient {

    /** Only graph files below /graphs with safe characters may be proxied (no traversal). */
    private static final Pattern SAFE_GRAPH = Pattern.compile("^[A-Za-z0-9_\\-]+(/[A-Za-z0-9_\\-]+)*\\.png$");
    private static final Pattern SAFE_KEY = Pattern.compile("^[a-z_]{1,64}$");

    private final RestClient rest;

    public MlServiceClient(@Qualifier("mlRestClient") RestClient rest) {
        this.rest = rest;
    }

    private <T> T call(String what, Supplier<T> supplier) {
        try {
            return supplier.get();
        } catch (ResourceAccessException e) {
            throw new MlServiceUnavailableException(what + ": " + e.getMessage(), e);
        } catch (MlValidationException | MlNotFoundException | MlServiceException e) {
            throw e;
        } catch (RestClientException e) {
            throw new MlServiceException(what + " failed: " + e.getMessage());
        }
    }

    private RestClient.ResponseSpec retrieve(RestClient.RequestHeadersSpec<?> spec) {
        return spec.retrieve()
                .onStatus(s -> s.value() == 422 || s.value() == 400, (req, res) -> {
                    String body = new String(res.getBody().readAllBytes(), StandardCharsets.UTF_8);
                    throw new MlValidationException("The ML service rejected the input.", body);
                })
                .onStatus(s -> s.value() == 404, (req, res) -> {
                    throw new MlNotFoundException("Resource not found in ML service: " + req.getURI().getPath());
                })
                .onStatus(HttpStatusCode::isError, (req, res) -> {
                    throw new MlServiceException("ML service returned HTTP " + res.getStatusCode().value());
                });
    }

    public MlPrediction predict(MlPredictRequest request) {
        return call("predict", () -> retrieve(rest.post().uri("/api/v1/predict")
                .contentType(MediaType.APPLICATION_JSON).body(request)).body(MlPrediction.class));
    }

    public MlBatchResponse predictBatch(MlBatchRequest request) {
        return call("batch predict", () -> retrieve(rest.post().uri("/api/v1/predict/batch")
                .contentType(MediaType.APPLICATION_JSON).body(request)).body(MlBatchResponse.class));
    }

    public JsonNode health() {
        return getJson("/health");
    }

    public JsonNode models() {
        return getJson("/api/v1/models");
    }

    public JsonNode modelMetrics(String model) {
        requireKey(model);
        return getJson("/api/v1/models/" + model + "/metrics");
    }

    public JsonNode compare() {
        return getJson("/api/v1/models/compare");
    }

    public JsonNode explain(String model) {
        requireKey(model);
        return getJson("/api/v1/explain/" + model);
    }

    public JsonNode datasetSummary() {
        return getJson("/api/v1/dataset/summary");
    }

    public JsonNode datasetGraphs() {
        return getJson("/api/v1/dataset/graphs");
    }

    public JsonNode experiments() {
        return getJson("/api/v1/experiments");
    }

    public JsonNode experiment(String key) {
        requireKey(key);
        return getJson("/api/v1/experiments/" + key);
    }

    public byte[] graph(String relativePath) {
        if (relativePath == null || !SAFE_GRAPH.matcher(relativePath).matches()) {
            throw new MlNotFoundException("Invalid graph path");
        }
        return call("graph", () -> retrieve(rest.get().uri("/graphs/" + relativePath)).body(byte[].class));
    }

    private JsonNode getJson(String path) {
        return call("GET " + path, () -> retrieve(rest.get().uri(path).accept(MediaType.APPLICATION_JSON)).body(JsonNode.class));
    }

    private static void requireKey(String key) {
        if (key == null || !SAFE_KEY.matcher(key).matches()) {
            throw new MlNotFoundException("Unknown identifier");
        }
    }
}
