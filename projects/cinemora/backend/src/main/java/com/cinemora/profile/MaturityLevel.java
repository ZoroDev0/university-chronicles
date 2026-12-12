package com.cinemora.profile;

import java.util.Set;

/** Viewer maturity setting; decides which content ratings a profile may play. */
public enum MaturityLevel {
    KIDS(Set.of("G", "PG", "TV-Y", "TV-Y7", "TV-G", "TV-PG")),
    TEEN(Set.of("G", "PG", "PG-13", "TV-Y", "TV-Y7", "TV-G", "TV-PG", "TV-14")),
    ADULT(Set.of());

    private final Set<String> allowedRatings;

    MaturityLevel(Set<String> allowedRatings) {
        this.allowedRatings = allowedRatings;
    }

    /** ADULT may play everything; other levels only the listed ratings. */
    public boolean allows(String contentRating) {
        if (this == ADULT) {
            return true;
        }
        return contentRating != null && allowedRatings.contains(contentRating.toUpperCase());
    }
}
