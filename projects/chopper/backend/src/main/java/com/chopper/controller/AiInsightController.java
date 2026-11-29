package com.chopper.controller;

import com.chopper.config.AiProperties;
import com.chopper.dto.AiInsightDtos.AiInsightRequest;
import com.chopper.dto.AiInsightDtos.AiInsightResponse;
import com.chopper.dto.AiInsightDtos.AiStatus;
import com.chopper.exception.Exceptions.RateLimitedException;
import com.chopper.service.AiInsightService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@RestController
@RequestMapping("/api/insights/ai")
@Tag(name = "AI insights", description = "Plain-language explanation of a model result plus general healthy-habit guidance (educational)")
public class AiInsightController {

    private final AiInsightService service;
    private final AiProperties ai;
    /** Sliding one-minute window per client address — protects the paid LLM key. */
    private final Map<String, Deque<Long>> windows = new ConcurrentHashMap<>();

    public AiInsightController(AiInsightService service, AiProperties ai) {
        this.service = service;
        this.ai = ai;
    }

    @GetMapping("/status")
    @Operation(summary = "Which AI provider (if any) is configured")
    public AiStatus status() {
        return service.status();
    }

    @PostMapping
    @Operation(summary = "Explain why the model scored this patient as it did, with general healthy-habit guidance")
    public AiInsightResponse explain(@Valid @RequestBody AiInsightRequest request, HttpServletRequest http) {
        throttle(clientKey(http));
        return service.explain(request);
    }

    private static String clientKey(HttpServletRequest http) {
        String fwd = http.getHeader("X-Forwarded-For");
        return fwd != null && !fwd.isBlank() ? fwd.split(",")[0].trim() : http.getRemoteAddr();
    }

    void throttle(String key) {
        long now = System.currentTimeMillis();
        Deque<Long> q = windows.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (q) {
            while (!q.isEmpty() && now - q.peekFirst() > 60_000) {
                q.pollFirst();
            }
            if (q.size() >= ai.requestsPerMinute()) {
                throw new RateLimitedException("AI explanation limit reached (" + ai.requestsPerMinute() + " per minute). Please wait a moment.");
            }
            q.addLast(now);
        }
    }
}
