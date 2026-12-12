package com.chopper.config;

import com.chopper.client.MlServiceClient;
import org.springframework.boot.health.contributor.Health;
import org.springframework.boot.health.contributor.HealthIndicator;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/** Exposes the Python ML service state under /actuator/health (component "mlService"). */
@Component("mlService")
public class MlServiceHealthIndicator implements HealthIndicator {

    private final MlServiceClient ml;

    public MlServiceHealthIndicator(MlServiceClient ml) {
        this.ml = ml;
    }

    @Override
    public Health health() {
        try {
            JsonNode h = ml.health();
            Health.Builder b = "UP".equals(h.path("status").asString()) ? Health.up() : Health.status("DEGRADED");
            return b.withDetail("modelsLoaded", h.path("models_loaded").size())
                    .withDetail("defaultModel", h.path("default_model").asString(""))
                    .build();
        } catch (RuntimeException e) {
            return Health.down().withDetail("error", e.getClass().getSimpleName()).build();
        }
    }
}
