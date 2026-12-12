package com.cinemora.ai.chat;

import com.cinemora.movie.MovieSummaryDto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

public final class ChatDtos {

    private ChatDtos() {}

    /** How an assistant message was produced. */
    public enum Mode {
        /** Written by the configured LLM from retrieved catalogue context. */
        LLM,
        /** No LLM configured: templated answer over local semantic search results. */
        DEMO_FALLBACK,
        /** LLM configured but the call failed: templated answer over retrieval results. */
        LLM_ERROR_FALLBACK
    }

    public record ChatRequest(Long sessionId, @NotBlank @Size(max = 1000) String message) {}

    public record MessageDto(Long id, String role, String content, String mode, List<MovieSummaryDto> references,
                             Instant createdAt) {}

    public record RetrievedCandidate(Long movieId, String title, double score) {}

    /** Transparency block for the demo: shows what the retriever found and which constraints were applied. */
    public record RetrievalTrace(String embeddingModel, boolean semanticEmbedding, String llmModel,
                                 List<String> constraints, List<RetrievedCandidate> candidates) {}

    public record ChatResponse(Long sessionId, String sessionTitle, MessageDto userMessage, MessageDto reply,
                               Mode mode, RetrievalTrace retrieval) {}

    public record SessionDto(Long id, String title, Instant createdAt, Instant updatedAt) {

        static SessionDto from(ChatSession s) {
            return new SessionDto(s.getId(), s.getTitle(), s.getCreatedAt(), s.getUpdatedAt());
        }
    }

    public record AiStatus(boolean llmEnabled, String llmModel, String embeddingModel, boolean semanticEmbedding,
                           long indexedChunks, boolean indexReady, String mode) {}
}
