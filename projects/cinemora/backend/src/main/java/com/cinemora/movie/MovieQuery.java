package com.cinemora.movie;

/** Optional catalogue filters. Any null field is ignored. */
public record MovieQuery(String q, Long genreId, String genre, Integer year, Integer maxDuration) {}
