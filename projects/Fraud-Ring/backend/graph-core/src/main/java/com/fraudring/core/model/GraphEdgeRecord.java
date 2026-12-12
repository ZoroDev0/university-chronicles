package com.fraudring.core.model;

/**
 * Immutable edge record preserving original source directionality, signed polarity
 * (e.g., Bitcoin OTC/Alpha trust/distrust ratings), relationship type, weight, and step.
 */
public record GraphEdgeRecord(
        int sourceIndex,
        int targetIndex,
        String relationshipType,
        Byte edgeSign,
        Double weight,
        Long eventStep
) {
    public GraphEdgeRecord {
        if (sourceIndex < 0 || targetIndex < 0) {
            throw new IllegalArgumentException("Vertex indices must be non-negative.");
        }
        if (edgeSign != null && edgeSign != -1 && edgeSign != 0 && edgeSign != 1) {
            throw new IllegalArgumentException("edgeSign must be -1, 0, +1, or null.");
        }
        if (relationshipType == null || relationshipType.isBlank()) {
            relationshipType = "RELATIONSHIP";
        }
    }
}
