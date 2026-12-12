package com.fraudring.api.common;

import org.springframework.data.domain.Page;

import java.time.Instant;
import java.util.List;

public record PagedApiResponse<T>(
        List<T> data,
        PageMeta page,
        ApiResponse.ResponseMeta meta
) {
    public record PageMeta(int number, int size, long totalElements, int totalPages) {
    }

    public static <T> PagedApiResponse<T> from(Page<T> page, String requestId) {
        return new PagedApiResponse<>(
                page.getContent(),
                new PageMeta(page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages()),
                new ApiResponse.ResponseMeta(Instant.now(), requestId)
        );
    }

    public static <T> PagedApiResponse<T> of(List<T> content, int pageNumber, int pageSize, long totalElements, String requestId) {
        int totalPages = pageSize <= 0 ? 0 : (int) Math.ceil((double) totalElements / pageSize);
        return new PagedApiResponse<>(
                content,
                new PageMeta(pageNumber, pageSize, totalElements, totalPages),
                new ApiResponse.ResponseMeta(Instant.now(), requestId)
        );
    }
}
