package com.cinemora.ai.embedding;

import java.util.List;

/** Turns text into dense vectors. Implementations must be deterministic for a given {@link #modelId()}. */
public interface EmbeddingService {

    /** Identifier stored alongside each vector; vectors from different models are never compared. */
    String modelId();

    /** True when backed by a real neural embedding model (as opposed to the offline fallback). */
    boolean isSemantic();

    /** Minimum cosine similarity for a chunk to count as relevant with this model. */
    double minRelevance();

    float[] embed(String text);

    default List<float[]> embedAll(List<String> texts) {
        return texts.stream().map(this::embed).toList();
    }
}
