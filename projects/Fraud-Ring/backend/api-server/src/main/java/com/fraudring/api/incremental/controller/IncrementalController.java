package com.fraudring.api.incremental.controller;

import com.fraudring.api.common.ApiResponse;
import com.fraudring.api.common.RequestIdFilter;
import com.fraudring.api.incremental.dto.IncrementalDtos;
import com.fraudring.api.incremental.service.IncrementalService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/incremental")
public class IncrementalController {

    private final IncrementalService incrementalService;

    public IncrementalController(IncrementalService incrementalService) {
        this.incrementalService = incrementalService;
    }

    @PostMapping("/simulate")
    public ApiResponse<IncrementalDtos.IncrementalSimulationResponse> simulate(
            @Valid @RequestBody IncrementalDtos.SimulateIncrementalRequest request
    ) {
        return ApiResponse.of(incrementalService.simulate(request), RequestIdFilter.currentRequestId());
    }
}
