package com.chopper.controller;

import com.chopper.TestData;
import com.chopper.config.ChopperProperties;
import com.chopper.dto.PredictionDtos.PredictionRequest;
import com.chopper.exception.Exceptions.MlServiceUnavailableException;
import com.chopper.exception.Exceptions.MlValidationException;
import com.chopper.exception.Exceptions.NotFoundException;
import com.chopper.security.SecurityConfig;
import com.chopper.service.PredictionService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(PredictionController.class)
@Import({SecurityConfig.class, PredictionControllerTest.Props.class})
class PredictionControllerTest {

    @TestConfiguration
    @EnableConfigurationProperties(ChopperProperties.class)
    static class Props {
    }

    @Autowired
    MockMvc mvc;

    @MockitoBean
    PredictionService service;

    private static String body(String features) {
        return "{\"model\":\"random_forest\",\"features\":" + features + "}";
    }

    @Test
    void validRequestReturnsPrediction() throws Exception {
        when(service.predict(any(PredictionRequest.class)))
                .thenReturn(com.chopper.service.PredictionServiceTestAccess.response(TestData.mlPrediction(), 7L));
        mvc.perform(post("/api/predictions").contentType(MediaType.APPLICATION_JSON).content(body(TestData.PATIENT_JSON)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.recordId").value(7))
                .andExpect(jsonPath("$.predictedClass").value(1))
                .andExpect(jsonPath("$.probability").value(0.62))
                .andExpect(jsonPath("$.explanation.contributions[0].feature").value("Glucose"))
                .andExpect(jsonPath("$.disclaimer").exists());
    }

    @Test
    void outOfRangeFeatureIsRejectedWithFieldError() throws Exception {
        String bad = TestData.PATIENT_JSON.replace("\"Glucose\":138", "\"Glucose\":500");
        mvc.perform(post("/api/predictions").contentType(MediaType.APPLICATION_JSON).content(body(bad)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title").value("Validation failed"))
                .andExpect(jsonPath("$.errors['features.glucose']").exists());
        verify(service, never()).predict(any());
    }

    @Test
    void missingFeatureAndBadModelNameRejected() throws Exception {
        String missing = TestData.PATIENT_JSON.replace("\"Age\":47", "\"Age\":null");
        mvc.perform(post("/api/predictions").contentType(MediaType.APPLICATION_JSON).content(body(missing)))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/predictions").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"model\":\"../etc\",\"features\":" + TestData.PATIENT_JSON + "}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.model").exists());
    }

    @Test
    void malformedJsonRejected() throws Exception {
        mvc.perform(post("/api/predictions").contentType(MediaType.APPLICATION_JSON).content("{not json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title").value("Malformed request"));
    }

    @Test
    void mlServiceDownGives503() throws Exception {
        when(service.predict(any())).thenThrow(new MlServiceUnavailableException("down", null));
        mvc.perform(post("/api/predictions").contentType(MediaType.APPLICATION_JSON).content(body(TestData.PATIENT_JSON)))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.title").value("ML service unavailable"));
    }

    @Test
    void mlValidationErrorGives400WithDetail() throws Exception {
        when(service.predict(any())).thenThrow(new MlValidationException("rejected", "{\"detail\":\"x\"}"));
        mvc.perform(post("/api/predictions").contentType(MediaType.APPLICATION_JSON).content(body(TestData.PATIENT_JSON)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mlDetail").value("{\"detail\":\"x\"}"));
    }

    @Test
    void unknownRecordGives404() throws Exception {
        when(service.get(99L)).thenThrow(new NotFoundException("Prediction record 99 not found"));
        mvc.perform(get("/api/predictions/99")).andExpect(status().isNotFound());
    }

    @Test
    void historyPageSizeIsValidated() throws Exception {
        mvc.perform(get("/api/predictions").param("size", "1000")).andExpect(status().isBadRequest());
    }
}
