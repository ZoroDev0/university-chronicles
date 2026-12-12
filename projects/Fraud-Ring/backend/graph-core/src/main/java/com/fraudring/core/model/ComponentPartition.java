package com.fraudring.core.model;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/**
 * Canonical connected-component partition of a graph's vertex set {0..V-1}.
 *
 * <p>Because different algorithms (DFS, BFS, DSU, Baseline) assign arbitrary internal
 * component labels, this class normalizes components deterministically:
 * <ol>
 *   <li>Vertices within each component are sorted ascending by dense vertex index.</li>
 *   <li>Components are ordered by descending size, breaking ties by ascending minimum vertex index.</li>
 *   <li>Canonical component IDs are assigned {@code 0..C-1} in that deterministic order.</li>
 * </ol>
 * Partition equivalence compares actual normalized vertex sets, never raw labels.
 */
public final class ComponentPartition {

    private final int vertexCount;
    private final int[] canonicalComponentIdByVertex;
    private final List<int[]> canonicalComponents;
    private final int largestComponentSize;
    private final int isolatedVertexCount;
    private final Map<Integer, Integer> sizeDistribution;

    private ComponentPartition(
            int vertexCount,
            int[] canonicalComponentIdByVertex,
            List<int[]> canonicalComponents,
            int largestComponentSize,
            int isolatedVertexCount,
            Map<Integer, Integer> sizeDistribution
    ) {
        this.vertexCount = vertexCount;
        this.canonicalComponentIdByVertex = canonicalComponentIdByVertex;
        this.canonicalComponents = canonicalComponents;
        this.largestComponentSize = largestComponentSize;
        this.isolatedVertexCount = isolatedVertexCount;
        this.sizeDistribution = sizeDistribution;
    }

    /**
     * Normalizes an arbitrary {@code rawComponentIdByVertex} array into a canonical partition.
     */
    public static ComponentPartition fromRawLabels(int[] rawComponentIdByVertex) {
        int n = rawComponentIdByVertex.length;
        if (n == 0) {
            return new ComponentPartition(0, new int[0], List.of(), 0, 0, Map.of());
        }

        // Group vertices by raw label while preserving ascending vertex order (iterating 0..n-1)
        Map<Integer, List<Integer>> groups = new HashMap<>();
        for (int v = 0; v < n; v++) {
            int label = rawComponentIdByVertex[v];
            if (label < 0) {
                throw new IllegalArgumentException("Unassigned vertex found at index " + v);
            }
            groups.computeIfAbsent(label, k -> new ArrayList<>()).add(v);
        }

        List<int[]> components = new ArrayList<>(groups.size());
        for (List<Integer> memberList : groups.values()) {
            int[] members = new int[memberList.size()];
            for (int i = 0; i < memberList.size(); i++) {
                members[i] = memberList.get(i);
            }
            // Already sorted ascending because we iterated v = 0..n-1
            components.add(members);
        }

        // Sort deterministically: descending size, then ascending smallest vertex index
        components.sort(Comparator
                .comparingInt((int[] c) -> c.length).reversed()
                .thenComparingInt(c -> c[0]));

        int[] canonicalIds = new int[n];
        int isolated = 0;
        Map<Integer, Integer> histogram = new TreeMap<>();
        for (int cid = 0; cid < components.size(); cid++) {
            int[] members = components.get(cid);
            int sz = members.length;
            if (sz == 1) {
                isolated++;
            }
            histogram.merge(sz, 1, Integer::sum);
            for (int v : members) {
                canonicalIds[v] = cid;
            }
        }

        int largest = components.isEmpty() ? 0 : components.get(0).length;
        return new ComponentPartition(
                n,
                canonicalIds,
                Collections.unmodifiableList(components),
                largest,
                isolated,
                Collections.unmodifiableMap(histogram)
        );
    }

    public int vertexCount() {
        return vertexCount;
    }

    public int componentCount() {
        return canonicalComponents.size();
    }

    public int componentIdOf(int vertexIndex) {
        return canonicalComponentIdByVertex[vertexIndex];
    }

    public int[] canonicalComponentIdArrayCopy() {
        return Arrays.copyOf(canonicalComponentIdByVertex, canonicalComponentIdByVertex.length);
    }

    public List<int[]> components() {
        return canonicalComponents;
    }

    public int largestComponentSize() {
        return largestComponentSize;
    }

    public int isolatedVertexCount() {
        return isolatedVertexCount;
    }

    public Map<Integer, Integer> sizeDistribution() {
        return sizeDistribution;
    }

    public int[] sortedComponentSizesDescending() {
        int[] sizes = new int[canonicalComponents.size()];
        for (int i = 0; i < canonicalComponents.size(); i++) {
            sizes[i] = canonicalComponents.get(i).length;
        }
        return sizes;
    }

    /**
     * Exact set-based equivalence check across two partitions.
     * Because both partitions are normalized into sorted vertex arrays ordered by
     * (-size, minVertex), equality holds if and only if they represent the exact same
     * set partition of {0..V-1}.
     */
    public boolean hasEquivalentPartition(ComponentPartition other) {
        if (other == null) {
            return false;
        }
        if (this.vertexCount != other.vertexCount) {
            return false;
        }
        if (this.canonicalComponents.size() != other.canonicalComponents.size()) {
            return false;
        }
        for (int i = 0; i < this.canonicalComponents.size(); i++) {
            if (!Arrays.equals(this.canonicalComponents.get(i), other.canonicalComponents.get(i))) {
                return false;
            }
        }
        return true;
    }
}
