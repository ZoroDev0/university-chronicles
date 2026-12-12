package com.cinemora.ai.rag;

import java.util.ArrayList;
import java.util.List;

/** Hard filters extracted from a natural-language request. Null fields are unconstrained. */
public record QueryConstraints(
        Integer maxRuntime,
        Integer minRuntime,
        Integer minYear,
        Integer maxYear,
        boolean familyFriendly,
        Long referenceMovieId,
        String referenceTitle,
        List<Long> genreIds,
        String semanticQuery) {

    public List<String> describe() {
        List<String> out = new ArrayList<>();
        if (maxRuntime != null) out.add("runtime ≤ " + maxRuntime + " min");
        if (minRuntime != null) out.add("runtime ≥ " + minRuntime + " min");
        if (minYear != null && maxYear != null) out.add("released " + minYear + "–" + maxYear);
        else if (minYear != null) out.add("released ≥ " + minYear);
        else if (maxYear != null) out.add("released ≤ " + maxYear);
        if (familyFriendly) out.add("family-friendly ratings only");
        if (referenceTitle != null) out.add("similar to " + referenceTitle);
        return out;
    }
}
