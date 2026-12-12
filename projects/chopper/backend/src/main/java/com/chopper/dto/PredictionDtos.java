package com.chopper.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;
import java.util.List;

/** Request/response DTOs for predictions (backend API, camelCase) and the ML-service wire format (snake_case). */
public final class PredictionDtos {

    private PredictionDtos() {
    }

    public static final String MODEL_NAME_PATTERN = "^[a-z_]{1,64}$";

    // ------------------------------------------------------------------ backend API
    public record PredictionRequest(
            @Pattern(regexp = MODEL_NAME_PATTERN, message = "must be a registered model name") String model,
            @Valid @NotNull PatientFeatures features,
            @Min(1) @Max(8) Integer topK) {
    }

    public record BatchPredictionRequest(
            @Pattern(regexp = MODEL_NAME_PATTERN, message = "must be a registered model name") String model,
            @NotEmpty @Size(max = 500) List<@Valid @NotNull PatientFeatures> records,
            boolean includeExplanations) {
    }

    public record ContributionDto(String feature, double value, double shapValue, String direction) {
    }

    public record ExplanationDto(String method, String explainer, String outputSpace, double baseValue,
                                 double explainedOutput, List<ContributionDto> contributions, String text, String note) {
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record PredictionResponse(Long recordId, OffsetDateTime timestamp, String modelName, String displayName,
                                     String modelVersion, int predictedClass, String predictedLabel, double probability,
                                     double threshold, String calibrationMethod, List<String> featuresTreatedAsMissing,
                                     ExplanationDto explanation, String disclaimer) {
    }

    public record BatchPredictionResponse(String modelName, int count, List<PredictionResponse> results, String disclaimer) {
    }

    public record PredictionHistoryItem(Long id, OffsetDateTime createdAt, String modelName, String modelVersion,
                                        int predictedClass, double probability, double threshold, String topFeatures) {
    }

    // ------------------------------------------------------------- ML service wire format
    public record MlPredictRequest(String model, PatientFeatures features, @JsonProperty("top_k") int topK) {
    }

    public record MlBatchRequest(String model, List<PatientFeatures> records,
                                 @JsonProperty("include_explanations") boolean includeExplanations,
                                 @JsonProperty("top_k") int topK) {
    }

    public record MlContribution(String feature, double value, @JsonProperty("shap_value") double shapValue, String direction) {
    }

    public record MlExplanation(String method, String explainer, @JsonProperty("output_space") String outputSpace,
                                @JsonProperty("base_value") double baseValue,
                                @JsonProperty("explained_output") double explainedOutput,
                                List<MlContribution> contributions, String text, String note) {
    }

    public record MlPrediction(@JsonProperty("model_name") String modelName,
                               @JsonProperty("display_name") String displayName,
                               @JsonProperty("model_version") String modelVersion,
                               @JsonProperty("predicted_class") int predictedClass,
                               @JsonProperty("predicted_label") String predictedLabel,
                               double probability, double threshold,
                               @JsonProperty("calibration_method") String calibrationMethod,
                               @JsonProperty("features_treated_as_missing") List<String> featuresTreatedAsMissing,
                               MlExplanation explanation, String disclaimer) {
    }

    public record MlBatchResponse(@JsonProperty("model_name") String modelName, int count,
                                  List<MlPrediction> results, String disclaimer) {
    }
}
