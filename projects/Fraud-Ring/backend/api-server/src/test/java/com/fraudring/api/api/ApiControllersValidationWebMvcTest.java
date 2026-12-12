package com.fraudring.api.api;

import com.fraudring.api.benchmark.controller.BenchmarkController;
import com.fraudring.api.benchmark.dto.BenchmarkDtos;
import com.fraudring.api.benchmark.service.BenchmarkService;
import com.fraudring.api.common.ApiExceptions;
import com.fraudring.api.common.GlobalExceptionHandler;
import com.fraudring.api.common.RequestIdFilter;
import com.fraudring.api.dataset.controller.DatasetController;
import com.fraudring.api.dataset.service.DatasetService;
import com.fraudring.api.experiment.model.ExperimentStatus;
import com.fraudring.api.ingestion.service.DatasetIngestionService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import org.mockito.ArgumentCaptor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Fast slice MockMvc + Mockito tests verifying Bean Validation, RFC 9457 error responses,
 * X-Request-Id propagation, HTTP 202 benchmark acceptance, 409 lock conflict, and 429 saturation.
 */
@WebMvcTest(controllers = {DatasetController.class, BenchmarkController.class})
@Import({GlobalExceptionHandler.class, RequestIdFilter.class, com.fraudring.api.config.AppProperties.class})
class ApiControllersValidationWebMvcTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private DatasetService datasetService;

    @MockitoBean
    private DatasetIngestionService ingestionService;

    @MockitoBean
    private BenchmarkService benchmarkService;

    @Test
    void rejectsInvalidSyntheticGenerationPayloadWithProblemDetailFieldErrors() throws Exception {
        String invalidJson = """
                {
                  "name": "",
                  "vertexCount": -5,
                  "targetEdgeCount": 10,
                  "seed": 42,
                  "topology": null,
                  "clusterCount": 0,
                  "isolatedPercentage": 150.0,
                  "duplicateEdgePercentage": -1.0
                }
                """;
        mockMvc.perform(post("/api/v1/datasets/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidJson))
                .andExpect(status().isBadRequest())
                .andExpect(header().exists("X-Request-Id"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.title").value("Validation Failed"))
                .andExpect(jsonPath("$.fieldErrors").isArray())
                .andExpect(jsonPath("$.requestId").isNotEmpty());
    }

    @Test
    void returns404WhenDatasetMissingAnd409WhenLockedByActiveExperiment() throws Exception {
        UUID missingId = UUID.randomUUID();
        when(datasetService.getDataset(missingId))
                .thenThrow(new ApiExceptions.ResourceNotFoundException("Dataset not found: " + missingId));

        mockMvc.perform(get("/api/v1/datasets/{id}", missingId))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.title").value("Resource Not Found"));

        UUID lockedId = UUID.randomUUID();
        doThrow(new ApiExceptions.ConflictException("Dataset locked by active experiment"))
                .when(datasetService).deleteDataset(lockedId);

        mockMvc.perform(delete("/api/v1/datasets/{id}", lockedId))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    void benchmarkSubmissionReturns202AcceptedAnd429WhenQueueSaturated() throws Exception {
        UUID dsId = UUID.randomUUID();
        UUID expId = UUID.randomUUID();
        when(benchmarkService.submitBenchmark(any())).thenReturn(
                new BenchmarkDtos.BenchmarkAcceptedResponse(
                        expId, dsId, ExperimentStatus.QUEUED,
                        "/api/v1/benchmarks/" + expId + "/status",
                        "/api/v1/benchmarks/" + expId + "/results",
                        "/api/v1/benchmarks/" + expId + "/export.csv",
                        Instant.now()
                ));

        String validReq = """
                {
                  "datasetId": "%s",
                  "algorithms": ["DFS", "BFS", "DSU"],
                  "warmupIterations": 2,
                  "measuredRepetitions": 5,
                  "validateEveryRun": true
                }
                """.formatted(dsId);

        mockMvc.perform(post("/api/v1/benchmarks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validReq))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.data.experimentId").value(expId.toString()))
                .andExpect(jsonPath("$.data.status").value("QUEUED"))
                .andExpect(jsonPath("$.meta.requestId").isNotEmpty());

        when(benchmarkService.submitBenchmark(any()))
                .thenThrow(new ApiExceptions.TooManyRequestsException("Benchmark queue full"));

        mockMvc.perform(post("/api/v1/benchmarks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validReq))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.status").value(429));
    }

    @Test
    void listsDatasetsWithWhitelistedServerSideSortAndStableTieBreakers() throws Exception {
        when(datasetService.listDatasets(any(), any(), any(), any(), any(Pageable.class))).thenReturn(Page.empty());

        mockMvc.perform(get("/api/v1/datasets").param("sort", "nodeCount,asc").param("page", "1").param("size", "500"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").isArray())
                .andExpect(jsonPath("$.page").exists());

        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
        verify(datasetService).listDatasets(isNull(), isNull(), isNull(), isNull(), captor.capture());
        Pageable pageable = captor.getValue();
        assertThat(pageable.getPageNumber()).isEqualTo(1);
        assertThat(pageable.getPageSize()).isEqualTo(100); // clamped
        List<Sort.Order> orders = pageable.getSort().toList();
        assertThat(orders.get(0).getProperty()).isEqualTo("nodeCount");
        assertThat(orders.get(0).getDirection()).isEqualTo(Sort.Direction.ASC);
        assertThat(orders.get(1).getProperty()).isEqualTo("createdAt");
        assertThat(orders.get(2).getProperty()).isEqualTo("id");
    }

    @Test
    void defaultsDatasetSortToNewestFirstAndRejectsUnknownSortProperties() throws Exception {
        when(datasetService.listDatasets(any(), any(), any(), any(), any(Pageable.class))).thenReturn(Page.empty());
        mockMvc.perform(get("/api/v1/datasets")).andExpect(status().isOk());
        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
        verify(datasetService).listDatasets(any(), any(), any(), any(), captor.capture());
        Sort.Order first = captor.getValue().getSort().toList().get(0);
        assertThat(first.getProperty()).isEqualTo("createdAt");
        assertThat(first.getDirection()).isEqualTo(Sort.Direction.DESC);

        mockMvc.perform(get("/api/v1/datasets").param("sort", "fileChecksumSha256,asc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value(org.hamcrest.Matchers.containsString("Unsupported sort property")));
    }
}
