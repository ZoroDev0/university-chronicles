package com.fraudring.core.validation;

import java.util.Collections;
import java.util.List;

/**
 * Result of auditing a connected-component partition (or cross-algorithm set of partitions)
 * against all formal graph-theoretic correctness invariants.
 */
public record ValidationReport(
        boolean valid,
        boolean everyVertexInExactlyOneComponent,
        boolean allEdgeEndpointsShareComponent,
        boolean everyComponentInternallyReachable,
        boolean isolatedVerticesAreSingletons,
        boolean allAlgorithmsEquivalent,
        List<String> violations
) {
    public ValidationReport {
        violations = violations != null ? Collections.unmodifiableList(violations) : List.of();
    }
}
