package com.cinemora.ai.embedding;

import java.util.List;
import org.springframework.ai.embedding.EmbeddingModel;

/** Neural embeddings through Spring AI (OpenAI or any OpenAI-compatible endpoint such as Gemini). */
public class SpringAiEmbeddingService implements EmbeddingService {

    private final EmbeddingModel model;
    private final String modelName;

    private final double minRelevance;

    public SpringAiEmbeddingService(EmbeddingModel model, String modelName, double minRelevance) {
        this.model = model;
        this.modelName = modelName;
        this.minRelevance = minRelevance;
    }

    /**
     * Neural embedding models differ in baseline similarity: Gemini embeddings score unrelated text around
     * 0.45 and relevant text around 0.6, while OpenAI text-embedding-3 scores are much lower overall.
     */
    public static double defaultMinRelevance(String modelName) {
        return modelName != null && modelName.toLowerCase().contains("gemini") ? 0.53 : 0.25;
    }

    @Override
    public String modelId() {
        return modelName;
    }

    @Override
    public boolean isSemantic() {
        return true;
    }

    @Override
    public double minRelevance() {
        return minRelevance;
    }

    @Override
    public float[] embed(String text) {
        return VectorMath.normalize(model.embed(text));
    }

    @Override
    public List<float[]> embedAll(List<String> texts) {
        return model.embed(texts).stream().map(VectorMath::normalize).toList();
    }
}
