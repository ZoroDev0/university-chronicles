package com.chopper.config;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.time.Duration;
import java.util.List;

@Validated
@ConfigurationProperties(prefix = "chopper")
public record ChopperProperties(
        @Valid @NotNull MlService mlService,
        @Valid @NotNull Predictions predictions,
        @Valid @NotNull Sync sync,
        @Valid @NotNull Security security,
        @NotNull List<String> corsAllowedOrigins,
        @NotBlank String disclaimer) {

    public record MlService(@NotBlank String baseUrl, @NotNull Duration connectTimeout, @NotNull Duration readTimeout) {
    }

    /** historyEnabled: persist predictions; storeInputs: also persist the raw health inputs (off by default). */
    public record Predictions(boolean historyEnabled, boolean storeInputs) {
    }

    public record Sync(boolean onStartup, int maxAttempts, @NotNull Duration retryDelay) {
    }

    public record Security(@NotBlank String adminUsername, @NotBlank String adminPassword) {
    }
}
