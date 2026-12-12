package com.fraudring.api.system.controller;

import com.fraudring.api.common.ApiResponse;
import com.fraudring.api.common.RequestIdFilter;
import com.fraudring.api.dataset.service.DatasetService;
import com.fraudring.api.system.service.RuntimeEnvironmentService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/system")
public class SystemController {

    private final RuntimeEnvironmentService environmentService;

    public SystemController(RuntimeEnvironmentService environmentService) {
        this.environmentService = environmentService;
    }

    @GetMapping("/environment")
    public ApiResponse<Map<String, Object>> getEnvironment() {
        Map<String, Object> env = new LinkedHashMap<>(environmentService.captureEnvironmentMetadata());
        env.put("epistemicNotice", DatasetService.EPISTEMIC_NOTICE);
        return ApiResponse.of(env, RequestIdFilter.currentRequestId());
    }
}
