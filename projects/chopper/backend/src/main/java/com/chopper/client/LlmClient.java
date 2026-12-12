package com.chopper.client;

import com.chopper.config.AiProperties;
import com.chopper.exception.Exceptions.MlServiceException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import tools.jackson.databind.JsonNode;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.List;
import java.util.Map;

/**
 * Minimal JSON-mode chat client for Google Gemini and xAI Grok.
 * Endpoints and model names are configurable (chopper.ai.*) so they can be updated without code changes.
 */
@Component
public class LlmClient {

    static final String GEMINI_DEFAULT_BASE = "https://generativelanguage.googleapis.com/v1beta";
    static final String GROK_DEFAULT_BASE = "https://api.x.ai/v1";

    private final AiProperties props;
    private final RestClient rest;

    @Autowired
    public LlmClient(AiProperties props, RestClient.Builder builder) {
        this.props = props;
        HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(http);
        factory.setReadTimeout(props.timeout());
        this.rest = builder.clone().requestFactory(factory).build();
    }

    /** Package-private constructor for tests (MockRestServiceServer-bound client). */
    LlmClient(AiProperties props, RestClient rest) {
        this.props = props;
        this.rest = rest;
    }

    public String provider() {
        return props.activeProvider();
    }

    /** Primary model (first entry of the configured, comma-separated fallback list). */
    public String model() {
        List<String> m = models();
        return m.isEmpty() ? null : m.get(0);
    }

    /** Configured models in fallback order, e.g. "gemini-3.1-flash-lite,gemini-3.6-flash". */
    public List<String> models() {
        AiProperties.Provider p = props.active();
        if (p == null || p.model() == null) return List.of();
        return java.util.Arrays.stream(p.model().split(",")).map(String::trim).filter(x -> !x.isEmpty()).toList();
    }

    /** Text answer plus the model that actually produced it. */
    public record Completion(String text, String model) {
    }

    /** Returns only the JSON text answer (see {@link #complete}). */
    public String completeJson(String system, String user) {
        return complete(system, user).text();
    }

    /**
     * Tries each configured model in order. Transient errors (HTTP 429/500/503) are retried once on the same
     * model; timeouts, retired models (404) and repeated transient errors move on to the next model.
     * Other errors (bad key, bad request) stop immediately.
     */
    public Completion complete(String system, String user) {
        if ("none".equals(props.activeProvider())) {
            throw new MlServiceException("No AI provider configured");
        }
        RestClientException last = null;
        for (String model : models()) {
            for (int attempt = 0; attempt < 2; attempt++) {
                try {
                    String text = "gemini".equals(props.activeProvider()) ? gemini(model, system, user) : grok(model, system, user);
                    return new Completion(text, model);
                } catch (RestClientResponseException e) {
                    last = e;
                    int code = e.getStatusCode().value();
                    if (code != 503 && code != 429 && code != 500 && code != 404) {
                        throw new MlServiceException("AI provider request failed: HTTP " + code);
                    }
                    if (code == 404) {
                        break;
                    }
                    sleepQuietly(800L * (attempt + 1));
                } catch (RestClientException e) {
                    last = e;
                    break;
                }
            }
        }
        String detail = last instanceof RestClientResponseException r ? "HTTP " + r.getStatusCode().value()
                : last == null ? "no model configured" : last.getClass().getSimpleName();
        throw new MlServiceException("AI provider request failed: " + detail);
    }

    private static void sleepQuietly(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
        }
    }

    private String gemini(String model, String system, String user) {
        AiProperties.Provider p = props.gemini();
        String base = p.baseUrl() == null || p.baseUrl().isBlank() ? GEMINI_DEFAULT_BASE : p.baseUrl();
        // Newer Gemini models spend part of the output budget on internal reasoning, so leave ample room.
        Map<String, Object> body = Map.of(
                "systemInstruction", Map.of("parts", List.of(Map.of("text", system))),
                "contents", List.of(Map.of("role", "user", "parts", List.of(Map.of("text", user)))),
                "generationConfig", Map.of("responseMimeType", "application/json", "temperature", 0.3, "maxOutputTokens", 8192));
        JsonNode res = rest.post().uri(base + "/models/{model}:generateContent", model)
                .header("x-goog-api-key", p.apiKey())
                .contentType(MediaType.APPLICATION_JSON).body(body)
                .retrieve().body(JsonNode.class);
        StringBuilder text = new StringBuilder();
        if (res != null) {
            for (JsonNode part : res.path("candidates").path(0).path("content").path("parts")) {
                if (!part.path("thought").asBoolean(false) && part.has("text")) {
                    text.append(part.path("text").asString(""));
                }
            }
        }
        if (text.isEmpty() || text.toString().isBlank()) {
            throw new MlServiceException("Empty Gemini response");
        }
        return text.toString();
    }

    private String grok(String model, String system, String user) {
        AiProperties.Provider p = props.grok();
        String base = p.baseUrl() == null || p.baseUrl().isBlank() ? GROK_DEFAULT_BASE : p.baseUrl();
        Map<String, Object> body = Map.of(
                "model", model,
                "temperature", 0.3,
                "response_format", Map.of("type", "json_object"),
                "messages", List.of(Map.of("role", "system", "content", system), Map.of("role", "user", "content", user)));
        JsonNode res = rest.post().uri(base + "/chat/completions")
                .header("Authorization", "Bearer " + p.apiKey())
                .contentType(MediaType.APPLICATION_JSON).body(body)
                .retrieve().body(JsonNode.class);
        JsonNode text = res == null ? null : res.path("choices").path(0).path("message").path("content");
        if (text == null || text.isMissingNode() || text.asString("").isBlank()) {
            throw new MlServiceException("Empty Grok response");
        }
        return text.asString();
    }
}
