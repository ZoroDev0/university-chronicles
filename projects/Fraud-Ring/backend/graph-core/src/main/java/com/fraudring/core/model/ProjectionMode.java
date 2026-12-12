package com.fraudring.core.model;

/**
 * Documents whether undirected connected-component algorithms operate on a natively
 * undirected graph or an explicit undirected projection (weakly connected components)
 * derived from a directed source graph.
 */
public enum ProjectionMode {
    NATIVE_UNDIRECTED,
    UNDIRECTED_PROJECTION
}
