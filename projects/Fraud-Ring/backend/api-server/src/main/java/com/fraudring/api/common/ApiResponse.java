package com.fraudring.api.common;

import java.time.Instant;

public record ApiResponse<T>(
        T data,
        ResponseMeta meta
) {
    public record ResponseMeta(Instant timestamp, String requestId) {
    }

    public static <T> ApiResponse<T> of(T data, String requestId) {
        return new ApiResponse<>(data, new ResponseMeta(Instant.now(), requestId));
    }
}
