package com.fraudring.core.generator;

/**
 * Supported deterministic synthetic graph topologies (Brief §6).
 */
public enum TopologyType {
    ISOLATED_VERTICES,
    SINGLE_LARGE_COMPONENT,
    MULTIPLE_DISCONNECTED_CLUSTERS,
    SPARSE_RANDOM,
    DENSE_GRAPH,
    STAR,
    LONG_CHAIN,
    MIXED_REALISTIC
}
