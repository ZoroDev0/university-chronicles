package com.cinemora.ai.embedding;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.List;

public final class VectorMath {

    private VectorMath() {}

    public static float[] normalize(float[] v) {
        double norm = 0;
        for (float x : v) norm += x * x;
        if (norm == 0) return v;
        float inv = (float) (1.0 / Math.sqrt(norm));
        float[] out = new float[v.length];
        for (int i = 0; i < v.length; i++) out[i] = v[i] * inv;
        return out;
    }

    /** Cosine similarity; returns 0 for mismatched dimensions or zero vectors. */
    public static double cosine(float[] a, float[] b) {
        if (a == null || b == null || a.length != b.length) return 0;
        double dot = 0, na = 0, nb = 0;
        for (int i = 0; i < a.length; i++) {
            dot += a[i] * b[i];
            na += a[i] * a[i];
            nb += b[i] * b[i];
        }
        if (na == 0 || nb == 0) return 0;
        return dot / (Math.sqrt(na) * Math.sqrt(nb));
    }

    /** Weighted sum of vectors, then normalised. */
    public static float[] blend(List<float[]> vectors, List<Double> weights) {
        if (vectors.isEmpty()) return new float[0];
        float[] out = new float[vectors.get(0).length];
        for (int k = 0; k < vectors.size(); k++) {
            float[] v = vectors.get(k);
            if (v.length != out.length) continue;
            double w = weights.get(k);
            for (int i = 0; i < out.length; i++) out[i] += (float) (v[i] * w);
        }
        return normalize(out);
    }

    public static byte[] toBytes(float[] v) {
        ByteBuffer buf = ByteBuffer.allocate(v.length * Float.BYTES).order(ByteOrder.LITTLE_ENDIAN);
        for (float x : v) buf.putFloat(x);
        return buf.array();
    }

    public static float[] fromBytes(byte[] bytes) {
        ByteBuffer buf = ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN);
        float[] v = new float[bytes.length / Float.BYTES];
        for (int i = 0; i < v.length; i++) v[i] = buf.getFloat();
        return v;
    }
}
