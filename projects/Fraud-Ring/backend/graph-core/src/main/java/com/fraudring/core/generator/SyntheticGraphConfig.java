package com.fraudring.core.generator;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;

/**
 * Configuration for deterministic synthetic graph generation with mathematical feasibility checks.
 */
public record SyntheticGraphConfig(
        String datasetName,
        int vertexCount,
        int targetEdgeCount,
        long seed,
        TopologyType topology,
        int clusterCount,
        double isolatedPercentage,
        double duplicateEdgePercentage,
        Map<String, Double> relationshipTypeDistribution
) {
    public SyntheticGraphConfig {
        Objects.requireNonNull(topology, "topology");
        if (datasetName == null || datasetName.isBlank()) {
            datasetName = "Synthetic " + topology.name() + " (V=" + vertexCount + ", seed=" + seed + ")";
        }
        if (relationshipTypeDistribution == null || relationshipTypeDistribution.isEmpty()) {
            Map<String, Double> defaults = new LinkedHashMap<>();
            defaults.put("TRANSFER", 0.65);
            defaults.put("SHARED_DEVICE", 0.20);
            defaults.put("SHARED_INSTRUMENT", 0.15);
            relationshipTypeDistribution = Collections.unmodifiableMap(defaults);
        } else {
            relationshipTypeDistribution = Collections.unmodifiableMap(new LinkedHashMap<>(relationshipTypeDistribution));
        }
        validateParameters(
                vertexCount,
                targetEdgeCount,
                topology,
                clusterCount,
                isolatedPercentage,
                duplicateEdgePercentage,
                relationshipTypeDistribution
        );
    }

    private static void validateParameters(
            int vertexCount,
            int targetEdgeCount,
            TopologyType topology,
            int clusterCount,
            double isolatedPercentage,
            double duplicateEdgePercentage,
            Map<String, Double> relDist
    ) {
        if (vertexCount < 0) {
            throw new IllegalArgumentException("vertexCount must be >= 0");
        }
        if (targetEdgeCount < 0) {
            throw new IllegalArgumentException("targetEdgeCount must be >= 0");
        }
        if (isolatedPercentage < 0.0 || isolatedPercentage > 100.0) {
            throw new IllegalArgumentException("isolatedPercentage must be between 0 and 100");
        }
        if (duplicateEdgePercentage < 0.0 || duplicateEdgePercentage > 100.0) {
            throw new IllegalArgumentException("duplicateEdgePercentage must be between 0 and 100");
        }
        double weightSum = 0.0;
        for (Map.Entry<String, Double> entry : relDist.entrySet()) {
            if (entry.getKey() == null || entry.getKey().isBlank()) {
                throw new IllegalArgumentException("relationship type key must not be blank");
            }
            if (entry.getValue() == null || entry.getValue() <= 0.0) {
                throw new IllegalArgumentException("relationship type weight must be > 0");
            }
            weightSum += entry.getValue();
        }
        if (weightSum <= 0.0) {
            throw new IllegalArgumentException("relationshipTypeDistribution must have positive total weight");
        }

        int isolatedCount = (int) Math.floor(vertexCount * (isolatedPercentage / 100.0));
        int activeVertices = vertexCount - isolatedCount;
        long maxSimpleEdges = activeVertices >= 2 ? ((long) activeVertices * (activeVertices - 1L)) / 2L : 0L;

        switch (topology) {
            case ISOLATED_VERTICES -> {
                if (targetEdgeCount != 0) {
                    throw new IllegalArgumentException("ISOLATED_VERTICES topology requires targetEdgeCount == 0");
                }
            }
            case SINGLE_LARGE_COMPONENT -> {
                if (activeVertices >= 2 && targetEdgeCount < activeVertices - 1) {
                    throw new IllegalArgumentException(
                            "SINGLE_LARGE_COMPONENT requires at least (activeVertices - 1) = "
                                    + (activeVertices - 1) + " edges (requested " + targetEdgeCount + ")");
                }
                if (targetEdgeCount > maxSimpleEdges) {
                    throw new IllegalArgumentException(
                            "targetEdgeCount (" + targetEdgeCount + ") exceeds max simple undirected edges ("
                                    + maxSimpleEdges + ") for " + activeVertices + " active vertices");
                }
            }
            case MULTIPLE_DISCONNECTED_CLUSTERS -> {
                if (clusterCount < 2) {
                    throw new IllegalArgumentException("MULTIPLE_DISCONNECTED_CLUSTERS requires clusterCount >= 2");
                }
                if (activeVertices < clusterCount) {
                    throw new IllegalArgumentException(
                            "activeVertices (" + activeVertices + ") must be >= clusterCount (" + clusterCount + ")");
                }
                int minEdges = activeVertices - clusterCount;
                if (targetEdgeCount < minEdges) {
                    throw new IllegalArgumentException(
                            "MULTIPLE_DISCONNECTED_CLUSTERS requires at least " + minEdges + " edges to connect "
                                    + clusterCount + " clusters (requested " + targetEdgeCount + ")");
                }
                long maxClusterEdges = maxIntraClusterEdges(activeVertices, clusterCount);
                if (targetEdgeCount > maxClusterEdges) {
                    throw new IllegalArgumentException(
                            "targetEdgeCount (" + targetEdgeCount + ") exceeds max intra-cluster simple edges ("
                                    + maxClusterEdges + ") without merging clusters");
                }
            }
            case STAR -> {
                int expected = activeVertices >= 2 ? activeVertices - 1 : 0;
                if (targetEdgeCount != expected) {
                    throw new IllegalArgumentException(
                            "STAR topology requires targetEdgeCount == (activeVertices - 1) = " + expected);
                }
            }
            case LONG_CHAIN -> {
                int expected = activeVertices >= 2 ? activeVertices - 1 : 0;
                if (targetEdgeCount != expected) {
                    throw new IllegalArgumentException(
                            "LONG_CHAIN topology requires targetEdgeCount == (activeVertices - 1) = " + expected);
                }
            }
            case SPARSE_RANDOM, DENSE_GRAPH, MIXED_REALISTIC -> {
                if (targetEdgeCount > maxSimpleEdges) {
                    throw new IllegalArgumentException(
                            "targetEdgeCount (" + targetEdgeCount + ") exceeds max simple undirected edges ("
                                    + maxSimpleEdges + ") for " + activeVertices + " active vertices");
                }
            }
        }
    }

    private static long maxIntraClusterEdges(int activeVertices, int clusters) {
        int baseSize = activeVertices / clusters;
        int remainder = activeVertices % clusters;
        long total = 0;
        for (int c = 0; c < clusters; c++) {
            long sz = baseSize + (c < remainder ? 1 : 0);
            total += (sz * (sz - 1L)) / 2L;
        }
        return total;
    }
}
