package com.fraudring.core.generator;

import com.fraudring.core.model.AdjacencyListGraph;
import com.fraudring.core.model.GraphDirectionality;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Random;
import java.util.Set;

/**
 * Deterministic synthetic graph generator reproducing identical graphs for identical
 * seeds and {@link SyntheticGraphConfig} parameters across all 8 required topologies.
 */
public final class DeterministicGraphGenerator {

    public static final String GENERATOR_VERSION = "java-synth-gen-1.0.0";

    private DeterministicGraphGenerator() {
    }

    public static AdjacencyListGraph generate(SyntheticGraphConfig config) {
        Objects.requireNonNull(config, "config");

        Random rng = new Random(config.seed());
        int vCount = config.vertexCount();
        int isolatedCount = config.topology() == TopologyType.ISOLATED_VERTICES
                ? vCount
                : (int) Math.floor(vCount * (config.isolatedPercentage() / 100.0));
        int activeCount = vCount - isolatedCount;

        AdjacencyListGraph.Builder builder = AdjacencyListGraph.builder(GraphDirectionality.UNDIRECTED);
        String[] vertexIds = new String[vCount];
        for (int i = 0; i < vCount; i++) {
            String id = String.format("SYN_%06d", i);
            vertexIds[i] = id;
            builder.addVertex(id);
        }

        List<long[]> uniquePairs = new ArrayList<>(config.targetEdgeCount());
        Set<Long> seenPairs = new HashSet<>(Math.max(16, (int) (config.targetEdgeCount() / 0.75f) + 1));

        switch (config.topology()) {
            case ISOLATED_VERTICES -> {
                // Zero edges by definition
            }
            case STAR -> {
                for (int leaf = 1; leaf < activeCount; leaf++) {
                    addUnique(0, leaf, seenPairs, uniquePairs);
                }
            }
            case LONG_CHAIN -> {
                for (int i = 0; i < activeCount - 1; i++) {
                    addUnique(i, i + 1, seenPairs, uniquePairs);
                }
            }
            case SINGLE_LARGE_COMPONENT -> {
                // Random spanning tree over active vertices guarantees 1 component
                for (int i = 1; i < activeCount; i++) {
                    int parent = rng.nextInt(i);
                    addUnique(parent, i, seenPairs, uniquePairs);
                }
                addRandomEdgesInRange(0, activeCount, config.targetEdgeCount(), rng, seenPairs, uniquePairs);
            }
            case MULTIPLE_DISCONNECTED_CLUSTERS -> {
                int clusters = config.clusterCount();
                int baseSize = activeCount / clusters;
                int remainder = activeCount % clusters;
                int[][] ranges = new int[clusters][2];
                int offset = 0;
                for (int c = 0; c < clusters; c++) {
                    int sz = baseSize + (c < remainder ? 1 : 0);
                    ranges[c][0] = offset;
                    ranges[c][1] = offset + sz;
                    // Spanning tree within cluster c
                    for (int i = 1; i < sz; i++) {
                        int parent = offset + rng.nextInt(i);
                        addUnique(parent, offset + i, seenPairs, uniquePairs);
                    }
                    offset += sz;
                }
                // Fill remaining target edges strictly within clusters
                int safetyAttempts = 0;
                int maxAttempts = Math.max(10_000, config.targetEdgeCount() * 20);
                while (uniquePairs.size() < config.targetEdgeCount() && safetyAttempts < maxAttempts) {
                    safetyAttempts++;
                    int c = rng.nextInt(clusters);
                    int lo = ranges[c][0];
                    int hi = ranges[c][1];
                    int sz = hi - lo;
                    if (sz < 2) {
                        continue;
                    }
                    int u = lo + rng.nextInt(sz);
                    int v = lo + rng.nextInt(sz);
                    if (u != v) {
                        addUnique(u, v, seenPairs, uniquePairs);
                    }
                }
                // Deterministic scan fallback if cluster density is very high
                for (int c = 0; c < clusters && uniquePairs.size() < config.targetEdgeCount(); c++) {
                    int lo = ranges[c][0];
                    int hi = ranges[c][1];
                    for (int u = lo; u < hi && uniquePairs.size() < config.targetEdgeCount(); u++) {
                        for (int v = u + 1; v < hi && uniquePairs.size() < config.targetEdgeCount(); v++) {
                            addUnique(u, v, seenPairs, uniquePairs);
                        }
                    }
                }
            }
            case SPARSE_RANDOM, DENSE_GRAPH -> {
                addRandomEdgesInRange(0, activeCount, config.targetEdgeCount(), rng, seenPairs, uniquePairs);
            }
            case MIXED_REALISTIC -> {
                if (activeCount >= 2 && config.targetEdgeCount() > 0) {
                    int clusters = Math.max(2, Math.min(config.clusterCount() > 0 ? config.clusterCount() : 4, activeCount / 2));
                    int starSize = Math.min(Math.max(4, activeCount / 10), activeCount);
                    int chainSize = Math.min(Math.max(4, activeCount / 10), Math.max(0, activeCount - starSize));
                    int clusterRegion = activeCount - starSize - chainSize;

                    int cursor = 0;
                    // 1. Star motif
                    for (int i = 1; i < starSize && uniquePairs.size() < config.targetEdgeCount(); i++) {
                        addUnique(cursor, cursor + i, seenPairs, uniquePairs);
                    }
                    cursor += starSize;

                    // 2. Chain motif
                    for (int i = 0; i < chainSize - 1 && uniquePairs.size() < config.targetEdgeCount(); i++) {
                        addUnique(cursor + i, cursor + i + 1, seenPairs, uniquePairs);
                    }
                    cursor += chainSize;

                    // 3. Clustered region with spanning trees + internal dense edges
                    if (clusterRegion >= 2) {
                        int cCount = Math.max(1, Math.min(clusters, clusterRegion / 2));
                        int base = clusterRegion / cCount;
                        int rem = clusterRegion % cCount;
                        int[][] cRanges = new int[cCount][2];
                        for (int c = 0; c < cCount; c++) {
                            int sz = base + (c < rem ? 1 : 0);
                            cRanges[c][0] = cursor;
                            cRanges[c][1] = cursor + sz;
                            for (int i = 1; i < sz && uniquePairs.size() < config.targetEdgeCount(); i++) {
                                int parent = cursor + rng.nextInt(i);
                                addUnique(parent, cursor + i, seenPairs, uniquePairs);
                            }
                            cursor += sz;
                        }
                        int attempts = 0;
                        int maxAttempts = Math.max(10_000, config.targetEdgeCount() * 12);
                        while (uniquePairs.size() < config.targetEdgeCount() && attempts < maxAttempts) {
                            attempts++;
                            int c = rng.nextInt(cCount);
                            int lo = cRanges[c][0];
                            int hi = cRanges[c][1];
                            if (hi - lo < 2) {
                                continue;
                            }
                            int u = lo + rng.nextInt(hi - lo);
                            int v = lo + rng.nextInt(hi - lo);
                            if (u != v) {
                                addUnique(u, v, seenPairs, uniquePairs);
                            }
                        }
                    }
                    // If user requested more edges than intra-motif capacity, top up across active vertices
                    if (uniquePairs.size() < config.targetEdgeCount()) {
                        addRandomEdgesInRange(0, activeCount, config.targetEdgeCount(), rng, seenPairs, uniquePairs);
                    }
                }
            }
        }

        // Prepare cumulative relationship type distribution
        List<String> relKeys = new ArrayList<>(config.relationshipTypeDistribution().keySet());
        double[] cumWeights = new double[relKeys.size()];
        double totalWeight = 0.0;
        for (int i = 0; i < relKeys.size(); i++) {
            totalWeight += config.relationshipTypeDistribution().get(relKeys.get(i));
            cumWeights[i] = totalWeight;
        }

        long step = 1;
        for (long[] pair : uniquePairs) {
            int u = (int) pair[0];
            int v = (int) pair[1];
            String relType = pickRelType(rng, relKeys, cumWeights, totalWeight);
            double weight = Math.round((10.0 + rng.nextDouble() * 4990.0) * 100.0) / 100.0;
            builder.addEdge(vertexIds[u], vertexIds[v], relType, null, weight, step++);
        }

        // Deterministically inject requested duplicate/reverse edges without altering connectivity
        int duplicateCount = (int) Math.round(uniquePairs.size() * (config.duplicateEdgePercentage() / 100.0));
        if (!uniquePairs.isEmpty() && duplicateCount > 0) {
            for (int i = 0; i < duplicateCount; i++) {
                long[] pair = uniquePairs.get(rng.nextInt(uniquePairs.size()));
                int u = (int) pair[0];
                int v = (int) pair[1];
                boolean reverse = (i % 2 == 1);
                String relType = pickRelType(rng, relKeys, cumWeights, totalWeight);
                builder.addEdge(
                        vertexIds[reverse ? v : u],
                        vertexIds[reverse ? u : v],
                        relType,
                        null,
                        100.0,
                        step++
                );
            }
        }

        return builder.build();
    }

    private static void addRandomEdgesInRange(
            int lo,
            int hi,
            int targetCount,
            Random rng,
            Set<Long> seenPairs,
            List<long[]> uniquePairs
    ) {
        int span = hi - lo;
        if (span < 2 || uniquePairs.size() >= targetCount) {
            return;
        }
        long maxPossible = ((long) span * (span - 1L)) / 2L;
        int cappedTarget = (int) Math.min(targetCount, maxPossible);
        double density = (double) cappedTarget / (double) maxPossible;

        if (density > 0.6) {
            // For dense graphs, enumerate deterministically and Fisher-Yates shuffle remaining pairs
            List<long[]> remaining = new ArrayList<>();
            for (int u = lo; u < hi; u++) {
                for (int v = u + 1; v < hi; v++) {
                    long key = packPair(u, v);
                    if (!seenPairs.contains(key)) {
                        remaining.add(new long[]{u, v});
                    }
                }
            }
            for (int i = remaining.size() - 1; i > 0; i--) {
                int j = rng.nextInt(i + 1);
                long[] tmp = remaining.get(i);
                remaining.set(i, remaining.get(j));
                remaining.set(j, tmp);
            }
            int needed = cappedTarget - uniquePairs.size();
            for (int i = 0; i < Math.min(needed, remaining.size()); i++) {
                long[] p = remaining.get(i);
                addUnique((int) p[0], (int) p[1], seenPairs, uniquePairs);
            }
        } else {
            while (uniquePairs.size() < cappedTarget) {
                int u = lo + rng.nextInt(span);
                int v = lo + rng.nextInt(span);
                if (u != v) {
                    addUnique(u, v, seenPairs, uniquePairs);
                }
            }
        }
    }

    private static void addUnique(int u, int v, Set<Long> seenPairs, List<long[]> uniquePairs) {
        int a = Math.min(u, v);
        int b = Math.max(u, v);
        long key = packPair(a, b);
        if (seenPairs.add(key)) {
            uniquePairs.add(new long[]{a, b});
        }
    }

    private static long packPair(int a, int b) {
        return (((long) a) << 32) | (b & 0xFFFFFFFFL);
    }

    private static String pickRelType(Random rng, List<String> keys, double[] cumWeights, double totalWeight) {
        double r = rng.nextDouble() * totalWeight;
        for (int i = 0; i < cumWeights.length; i++) {
            if (r <= cumWeights[i]) {
                return keys.get(i);
            }
        }
        return keys.get(keys.size() - 1);
    }
}
