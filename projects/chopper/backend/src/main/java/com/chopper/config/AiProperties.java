package com.chopper.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

/**
 * Optional LLM used to phrase the patient-facing explanation (Gemini or Grok).
 * Keys are read from the environment and never sent to the browser. With provider "none" (default)
 * or a missing key, CHOPPER uses its built-in rule-based explanation instead.
 */
@ConfigurationProperties(prefix = "chopper.ai")
public record AiProperties(
        String provider,
        Provider gemini,
        Provider grok,
        Duration timeout,
        int requestsPerMinute) {

    public record Provider(String apiKey, String model, String baseUrl) {
        public boolean configured() {
            return apiKey != null && !apiKey.isBlank() && model != null && !model.isBlank();
        }
    }

    public AiProperties {
        provider = provider == null ? "none" : provider.trim().toLowerCase();
        timeout = timeout == null ? Duration.ofSeconds(25) : timeout;
        requestsPerMinute = requestsPerMinute <= 0 ? 10 : requestsPerMinute;
    }

    /** The provider that will actually be used, or "none". */
    public String activeProvider() {
        return switch (provider) {
            case "gemini" -> gemini != null && gemini.configured() ? "gemini" : "none";
            case "grok" -> grok != null && grok.configured() ? "grok" : "none";
            default -> "none";
        };
    }

    public Provider active() {
        return switch (activeProvider()) {
            case "gemini" -> gemini;
            case "grok" -> grok;
            default -> null;
        };
    }
}
