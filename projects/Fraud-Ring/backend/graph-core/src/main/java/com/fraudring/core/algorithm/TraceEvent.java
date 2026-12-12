package com.fraudring.core.algorithm;

import java.util.List;

/**
 * Lightweight trace event emitted ONLY during small-graph visual step-by-step tracing
 * (never allocated during timed benchmark runs).
 */
public record TraceEvent(
        int stepNumber,
        String action,
        int primaryVertex,
        int secondaryVertex,
        int componentCountOrId,
        List<Integer> structureSnapshot
) {
}
