package com.fraudring.api.ingestion.parser;

import java.util.List;
import java.util.Map;

/**
 * Single streamed input record produced by {@link StreamingTabularReader}.
 */
public record ParsedRow(
        long rowNumber,
        Map<String, String> namedValues,
        List<String> positionalValues,
        String rawSnippet,
        boolean malformed,
        String malformedReason
) {
    public String valueByKeyOrIndex(String columnSpec) {
        if (columnSpec == null || columnSpec.isBlank()) {
            return null;
        }
        String key = columnSpec.trim();
        if (namedValues != null && namedValues.containsKey(key)) {
            return namedValues.get(key);
        }
        if (positionalValues != null) {
            try {
                int idx = Integer.parseInt(key);
                if (idx >= 0 && idx < positionalValues.size()) {
                    return positionalValues.get(idx);
                }
            } catch (NumberFormatException ignored) {
                // Not a positional integer index
            }
        }
        return null;
    }
}
