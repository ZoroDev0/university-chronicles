package com.cinemora.ai.embedding;

import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Offline fallback embedding used when no AI provider key is configured.
 *
 * <p>It is a <b>lexical</b> model, not a neural one: normalised unigrams and bigrams are feature-hashed (FNV-1a with
 * signed buckets) into a fixed-size vector, weighted with sub-linear term frequency and L2-normalised. It captures
 * shared vocabulary (themes, moods, genres, people), not deeper meaning. The UI labels results produced with it as
 * demo-mode retrieval.
 */
public class LocalHashingEmbeddingService implements EmbeddingService {

    public static final String MODEL_ID = "local-hashing-v1";
    static final int DIMENSIONS = 2048;
    private static final double BIGRAM_WEIGHT = 0.7;

    @Override
    public String modelId() {
        return MODEL_ID;
    }

    @Override
    public boolean isSemantic() {
        return false;
    }

    @Override
    public double minRelevance() {
        return 0.05;
    }

    @Override
    public float[] embed(String text) {
        List<String> tokens = TextNormalizer.tokens(text);
        Map<String, Double> features = new HashMap<>();
        for (int i = 0; i < tokens.size(); i++) {
            features.merge(tokens.get(i), 1.0, Double::sum);
            if (i + 1 < tokens.size()) {
                features.merge(tokens.get(i) + "_" + tokens.get(i + 1), BIGRAM_WEIGHT, Double::sum);
            }
        }
        float[] vector = new float[DIMENSIONS];
        for (Map.Entry<String, Double> f : features.entrySet()) {
            int h = fnv1a(f.getKey());
            int bucket = Math.floorMod(h, DIMENSIONS);
            float sign = ((h >>> 31) == 0) ? 1f : -1f;
            vector[bucket] += sign * (float) (1 + Math.log(f.getValue()));
        }
        return VectorMath.normalize(vector);
    }

    static int fnv1a(String s) {
        int hash = 0x811c9dc5;
        for (byte b : s.getBytes(StandardCharsets.UTF_8)) {
            hash ^= (b & 0xff);
            hash *= 0x01000193;
        }
        return hash;
    }
}
