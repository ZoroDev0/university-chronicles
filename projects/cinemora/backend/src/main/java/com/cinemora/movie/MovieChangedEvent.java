package com.cinemora.movie;

/** Published after a movie is created, updated or deleted so derived data (e.g. embeddings) can refresh. */
public record MovieChangedEvent(Long movieId, boolean deleted) {}
