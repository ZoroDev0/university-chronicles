package com.chopper.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.time.OffsetDateTime;
import java.util.List;

/** AI / rule-based patient-facing explanation of a model result. */
public final class AiInsightDtos {

    private AiInsightDtos() {
    }

    /** Only structured measurements are accepted — no free text reaches the language model. */
    public record AiInsightRequest(
            @Pattern(regexp = PredictionDtos.MODEL_NAME_PATTERN, message = "must be a registered model name") String model,
            @Valid @NotNull PatientFeatures features) {
    }

    public record Factor(String feature, String value, String direction, String explanation) {
    }

    public record Habit(String title, String detail) {
    }

    public record AiInsightResponse(
            String source,            // "gemini" | "grok" | "built-in"
            String model,             // LLM model name, or null for built-in
            OffsetDateTime generatedAt,
            String predictionModel,
            int predictedClass,
            double probability,
            double threshold,
            String summary,
            List<Factor> factors,
            List<Habit> habits,
            String whenToSeeDoctor,
            String note,              // e.g. why the built-in explanation was used
            String disclaimer) {
    }

    public record AiStatus(String provider, boolean configured, String model, int requestsPerMinute) {
    }
}
