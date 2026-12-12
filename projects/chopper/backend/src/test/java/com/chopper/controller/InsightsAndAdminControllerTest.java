package com.chopper.controller;

import com.chopper.config.ChopperProperties;
import com.chopper.dto.CatalogDtos.SyncResult;
import com.chopper.exception.Exceptions.MlNotFoundException;
import com.chopper.security.SecurityConfig;
import com.chopper.service.InsightsService;
import com.chopper.service.ModelCatalogService;
import com.chopper.service.PredictionService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.json.JsonMapper;

import java.time.OffsetDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest({InsightsController.class, AdminController.class})
@Import({SecurityConfig.class, InsightsAndAdminControllerTest.Props.class})
class InsightsAndAdminControllerTest {

    @TestConfiguration
    @EnableConfigurationProperties(ChopperProperties.class)
    static class Props {
    }

    @Autowired
    MockMvc mvc;
    @MockitoBean
    ModelCatalogService catalog;
    @MockitoBean
    InsightsService insights;
    @MockitoBean
    PredictionService predictions;

    @Test
    void compareIsPassedThrough() throws Exception {
        when(insights.compare()).thenReturn(JsonMapper.builder().build().readTree("{\"selection\":{\"selected_model\":\"random_forest\"}}"));
        mvc.perform(get("/api/models/compare"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.selection.selected_model").value("random_forest"));
    }

    @Test
    void modelsComeFromCatalog() throws Exception {
        when(catalog.listModels()).thenReturn(List.of());
        mvc.perform(get("/api/models")).andExpect(status().isOk()).andExpect(jsonPath("$").isArray());
    }

    @Test
    void invalidModelNameRejected() throws Exception {
        mvc.perform(get("/api/explain/Bad-Name")).andExpect(status().isBadRequest());
    }

    @Test
    void graphIsProxiedAsPng() throws Exception {
        when(insights.graph("mandatory/graph_01_outcome_distribution.png")).thenReturn(new byte[]{(byte) 0x89, 'P', 'N', 'G'});
        mvc.perform(get("/api/graphs/mandatory/graph_01_outcome_distribution.png"))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/png"));
    }

    @Test
    void unknownGraphGives404() throws Exception {
        when(insights.graph(anyString())).thenThrow(new MlNotFoundException("Invalid graph path"));
        mvc.perform(get("/api/graphs/x/y.png")).andExpect(status().isNotFound());
    }

    @Test
    void adminEndpointsRequireAuthentication() throws Exception {
        mvc.perform(post("/api/admin/sync")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/admin/sync").with(httpBasic("admin", "wrong"))).andExpect(status().isUnauthorized());
    }

    @Test
    void adminCanSync() throws Exception {
        when(catalog.syncFromMlService()).thenReturn(new SyncResult(6, 120, 4, true, "random_forest", OffsetDateTime.now()));
        mvc.perform(post("/api/admin/sync").with(httpBasic("admin", "change-me")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.models").value(6));
    }
}
