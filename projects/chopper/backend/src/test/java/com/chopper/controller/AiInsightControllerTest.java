package com.chopper.controller;

import com.chopper.TestData;
import com.chopper.config.AiProperties;
import com.chopper.config.ChopperProperties;
import com.chopper.dto.AiInsightDtos.AiInsightResponse;
import com.chopper.security.SecurityConfig;
import com.chopper.service.AiInsightService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.OffsetDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(value = AiInsightController.class, properties = "chopper.ai.requests-per-minute=3")
@Import({SecurityConfig.class, AiInsightControllerTest.Props.class})
class AiInsightControllerTest {

    @TestConfiguration
    @EnableConfigurationProperties({ChopperProperties.class, AiProperties.class})
    static class Props {
    }

    @Autowired
    MockMvc mvc;
    @MockitoBean
    AiInsightService service;

    private static final String BODY = "{\"features\":" + TestData.PATIENT_JSON + "}";

    @Test
    void returnsExplanationAndRateLimits() throws Exception {
        when(service.explain(any())).thenReturn(new AiInsightResponse("built-in", null, OffsetDateTime.now(), "Random Forest", 1, 0.49, 0.24,
                "summary", List.of(), List.of(), "see a doctor", "note", "Notice"));
        for (int i = 0; i < 3; i++) {
            mvc.perform(post("/api/insights/ai").header("X-Forwarded-For", "10.0.0.9").contentType(MediaType.APPLICATION_JSON).content(BODY))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.source").value("built-in"));
        }
        mvc.perform(post("/api/insights/ai").header("X-Forwarded-For", "10.0.0.9").contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.title").value("Too many requests"));
        // another client is not affected
        mvc.perform(post("/api/insights/ai").header("X-Forwarded-For", "10.0.0.10").contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isOk());
    }

    @Test
    void invalidMeasurementsRejected() throws Exception {
        String bad = BODY.replace("\"Glucose\":138", "\"Glucose\":900");
        mvc.perform(post("/api/insights/ai").contentType(MediaType.APPLICATION_JSON).content(bad))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors['features.glucose']").exists());
    }
}
