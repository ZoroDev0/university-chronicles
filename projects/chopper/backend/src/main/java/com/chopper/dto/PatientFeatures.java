package com.chopper.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * The eight Pima input features. Ranges mirror ml-service/config/chopper.yaml (the ML service re-validates).
 * A value of 0 for Glucose, BloodPressure, SkinThickness, Insulin or BMI means "not measured".
 */
@Schema(description = "Eight Pima health indicators")
public record PatientFeatures(
        @JsonProperty("Pregnancies") @NotNull @Min(0) @Max(20) Integer pregnancies,
        @JsonProperty("Glucose") @NotNull @DecimalMin("0") @DecimalMax("300") Double glucose,
        @JsonProperty("BloodPressure") @NotNull @DecimalMin("0") @DecimalMax("200") Double bloodPressure,
        @JsonProperty("SkinThickness") @NotNull @DecimalMin("0") @DecimalMax("100") Double skinThickness,
        @JsonProperty("Insulin") @NotNull @DecimalMin("0") @DecimalMax("1000") Double insulin,
        @JsonProperty("BMI") @NotNull @DecimalMin("0") @DecimalMax("80") Double bmi,
        @JsonProperty("DiabetesPedigreeFunction") @NotNull @DecimalMin("0") @DecimalMax("3") Double diabetesPedigreeFunction,
        @JsonProperty("Age") @NotNull @Min(18) @Max(120) Integer age) {
}
