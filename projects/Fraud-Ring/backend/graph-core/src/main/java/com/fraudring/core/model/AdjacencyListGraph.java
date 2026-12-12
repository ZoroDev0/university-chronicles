package com.fraudring.core.model;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

/**
 * Compact adjacency-list graph G = (V, E) using dense integer vertex indexing (0..V-1).
 *
 * <p>Design invariants:
 * <ul>
 *   <li>Zero Spring, JPA, or database dependencies.</li>
 *   <li>Preserves original source directionality and signed/weighted edges.</li>
 *   <li>Always constructs a deterministic, deduplicated simple undirected adjacency list
 *       for connected-component experiments, explicitly recording {@link ProjectionMode}.</li>
 *   <li>Supports isolated vertices (degree 0) and tracks duplicate/reverse edges and
 *       rejected self-loops without altering connectivity.</li>
 * </ul>
 */
public final class AdjacencyListGraph {

    private final GraphDirectionality directionality;
    private final ProjectionMode projectionMode;
    private final int vertexCount;
    private final String[] indexToExternalId;
    private final Map<String, Integer> externalIdToIndex;
    private final int[][] undirectedAdjacency;
    private final int[][] directedOutAdjacency;
    private final int[] edgeSources;
    private final int[] edgeTargets;
    private final List<GraphEdgeRecord> originalEdges;
    private final int undirectedEdgeCount;
    private final int rawEdgeCount;
    private final int duplicateOrCollapsedEdgeCount;
    private final int selfLoopRejectedCount;
    private final int isolatedVertexCount;

    private AdjacencyListGraph(
            GraphDirectionality directionality,
            ProjectionMode projectionMode,
            String[] indexToExternalId,
            Map<String, Integer> externalIdToIndex,
            int[][] undirectedAdjacency,
            int[][] directedOutAdjacency,
            int[] edgeSources,
            int[] edgeTargets,
            List<GraphEdgeRecord> originalEdges,
            int undirectedEdgeCount,
            int rawEdgeCount,
            int duplicateOrCollapsedEdgeCount,
            int selfLoopRejectedCount
    ) {
        this.directionality = directionality;
        this.projectionMode = projectionMode;
        this.vertexCount = indexToExternalId.length;
        this.indexToExternalId = indexToExternalId;
        this.externalIdToIndex = externalIdToIndex;
        this.undirectedAdjacency = undirectedAdjacency;
        this.directedOutAdjacency = directedOutAdjacency;
        this.edgeSources = edgeSources;
        this.edgeTargets = edgeTargets;
        this.originalEdges = Collections.unmodifiableList(originalEdges);
        this.undirectedEdgeCount = undirectedEdgeCount;
        this.rawEdgeCount = rawEdgeCount;
        this.duplicateOrCollapsedEdgeCount = duplicateOrCollapsedEdgeCount;
        this.selfLoopRejectedCount = selfLoopRejectedCount;

        int isolated = 0;
        for (int[] neighbors : undirectedAdjacency) {
            if (neighbors.length == 0) {
                isolated++;
            }
        }
        this.isolatedVertexCount = isolated;
    }

    public GraphDirectionality directionality() {
        return directionality;
    }

    public ProjectionMode projectionMode() {
        return projectionMode;
    }

    public int vertexCount() {
        return vertexCount;
    }

    public int undirectedEdgeCount() {
        return undirectedEdgeCount;
    }

    public int rawEdgeCount() {
        return rawEdgeCount;
    }

    public int duplicateOrCollapsedEdgeCount() {
        return duplicateOrCollapsedEdgeCount;
    }

    public int selfLoopRejectedCount() {
        return selfLoopRejectedCount;
    }

    public int isolatedVertexCount() {
        return isolatedVertexCount;
    }

    public String externalId(int vertexIndex) {
        return indexToExternalId[vertexIndex];
    }

    public Integer indexOf(String externalId) {
        return externalIdToIndex.get(externalId);
    }

    /**
     * Returns the sorted, deduplicated undirected neighbor array for {@code vertexIndex}.
     * Callers must treat the returned array as read-only for zero-copy O(1) traversal performance.
     */
    public int[] undirectedNeighbors(int vertexIndex) {
        return undirectedAdjacency[vertexIndex];
    }

    public int undirectedDegree(int vertexIndex) {
        return undirectedAdjacency[vertexIndex].length;
    }

    /**
     * Returns the sorted directed out-neighbor array when {@code directionality == DIRECTED},
     * or the undirected neighbor array when {@code directionality == UNDIRECTED}.
     */
    public int[] directedOutNeighbors(int vertexIndex) {
        return directedOutAdjacency != null ? directedOutAdjacency[vertexIndex] : undirectedAdjacency[vertexIndex];
    }

    public List<GraphEdgeRecord> originalEdges() {
        return originalEdges;
    }

    /**
     * Number of valid (non-self-loop) input edges stored in primitive parallel arrays
     * for zero-allocation DSU and incremental processing.
     */
    public int validEdgeRecordCount() {
        return edgeSources.length;
    }

    public int edgeSource(int edgeOrdinal) {
        return edgeSources[edgeOrdinal];
    }

    public int edgeTarget(int edgeOrdinal) {
        return edgeTargets[edgeOrdinal];
    }

    /**
     * Deterministic theoretical structural footprint of the primitive adjacency arrays in bytes.
     * Used alongside JVM ThreadMXBean / JMH GC profiling for transparent memory reporting.
     */
    public long estimatedAdjacencyBytes() {
        long bytes = 16L + (long) vertexCount * 4L; // outer int[][] reference array (compressed oops)
        for (int[] adj : undirectedAdjacency) {
            bytes += 16L + (long) adj.length * 4L;
        }
        return bytes;
    }

    public static Builder builder(GraphDirectionality directionality) {
        return new Builder(directionality);
    }

    /**
     * Creates a graph directly from dense integer vertex count and edge index pairs (used for
     * high-speed benchmarking and deterministic synthetic generation without string mapping overhead).
     */
    public static AdjacencyListGraph fromIndexedEdges(
            int vertexCount,
            int[] edgeSources,
            int[] edgeTargets,
            GraphDirectionality directionality
    ) {
        if (vertexCount < 0) {
            throw new IllegalArgumentException("vertexCount must be >= 0");
        }
        Objects.requireNonNull(edgeSources, "edgeSources");
        Objects.requireNonNull(edgeTargets, "edgeTargets");
        if (edgeSources.length != edgeTargets.length) {
            throw new IllegalArgumentException("edgeSources and edgeTargets must have equal length");
        }

        String[] extIds = new String[vertexCount];
        Map<String, Integer> idMap = new HashMap<>(Math.max(16, (int) (vertexCount / 0.75f) + 1));
        for (int i = 0; i < vertexCount; i++) {
            String id = "V" + i;
            extIds[i] = id;
            idMap.put(id, i);
        }

        int rawEdges = edgeSources.length;
        int selfLoops = 0;

        // First pass: count undirected degrees (including duplicates, deduplicated during sort)
        int[] rawDeg = new int[vertexCount];
        int[] dirOutDeg = directionality == GraphDirectionality.DIRECTED ? new int[vertexCount] : null;
        for (int i = 0; i < rawEdges; i++) {
            int u = edgeSources[i];
            int v = edgeTargets[i];
            validateIndex(u, vertexCount);
            validateIndex(v, vertexCount);
            if (u == v) {
                selfLoops++;
                continue;
            }
            rawDeg[u]++;
            rawDeg[v]++;
            if (dirOutDeg != null) {
                dirOutDeg[u]++;
            }
        }

        int[][] tmpUndir = new int[vertexCount][];
        int[] fillUndir = new int[vertexCount];
        for (int i = 0; i < vertexCount; i++) {
            tmpUndir[i] = new int[rawDeg[i]];
        }

        int[][] tmpDir = dirOutDeg != null ? new int[vertexCount][] : null;
        int[] fillDir = dirOutDeg != null ? new int[vertexCount] : null;
        if (tmpDir != null) {
            for (int i = 0; i < vertexCount; i++) {
                tmpDir[i] = new int[dirOutDeg[i]];
            }
        }

        int validCount = rawEdges - selfLoops;
        int[] validSrc = new int[validCount];
        int[] validTgt = new int[validCount];
        int validCursor = 0;
        List<GraphEdgeRecord> records = new ArrayList<>(validCount);
        for (int i = 0; i < rawEdges; i++) {
            int u = edgeSources[i];
            int v = edgeTargets[i];
            if (u == v) {
                continue;
            }
            tmpUndir[u][fillUndir[u]++] = v;
            tmpUndir[v][fillUndir[v]++] = u;
            if (tmpDir != null) {
                tmpDir[u][fillDir[u]++] = v;
            }
            validSrc[validCursor] = u;
            validTgt[validCursor] = v;
            validCursor++;
            records.add(new GraphEdgeRecord(u, v, "RELATIONSHIP", null, null, null));
        }

        int totalUniqueDirectedStubs = 0;
        for (int i = 0; i < vertexCount; i++) {
            tmpUndir[i] = sortAndDeduplicate(tmpUndir[i]);
            totalUniqueDirectedStubs += tmpUndir[i].length;
            if (tmpDir != null) {
                tmpDir[i] = sortAndDeduplicate(tmpDir[i]);
            }
        }

        int uniqueUndirectedEdges = totalUniqueDirectedStubs / 2;
        int validRawEdges = rawEdges - selfLoops;
        int duplicateOrCollapsed = validRawEdges - uniqueUndirectedEdges;
        ProjectionMode mode = directionality == GraphDirectionality.DIRECTED
                ? ProjectionMode.UNDIRECTED_PROJECTION
                : ProjectionMode.NATIVE_UNDIRECTED;

        return new AdjacencyListGraph(
                directionality,
                mode,
                extIds,
                Collections.unmodifiableMap(idMap),
                tmpUndir,
                tmpDir,
                validSrc,
                validTgt,
                records,
                uniqueUndirectedEdges,
                rawEdges,
                duplicateOrCollapsed,
                selfLoops
        );
    }

    private static void validateIndex(int idx, int vertexCount) {
        if (idx < 0 || idx >= vertexCount) {
            throw new IllegalArgumentException("Vertex index out of bounds: " + idx + " for V=" + vertexCount);
        }
    }

    private static int[] sortAndDeduplicate(int[] arr) {
        if (arr.length <= 1) {
            return arr;
        }
        Arrays.sort(arr);
        int unique = 1;
        for (int i = 1; i < arr.length; i++) {
            if (arr[i] != arr[i - 1]) {
                arr[unique++] = arr[i];
            }
        }
        return unique == arr.length ? arr : Arrays.copyOf(arr, unique);
    }

    public static final class Builder {
        private final GraphDirectionality directionality;
        private final Map<String, Integer> idToIndex = new LinkedHashMap<>();
        private final List<String> indexToId = new ArrayList<>();
        private final List<GraphEdgeRecord> edges = new ArrayList<>();
        private int rawEdgeCount = 0;
        private int selfLoopRejectedCount = 0;
        private boolean sortExternalIdsCanonically = false;

        private Builder(GraphDirectionality directionality) {
            this.directionality = Objects.requireNonNull(directionality, "directionality");
        }

        /**
         * If enabled, assigns dense indices in lexicographical order of external IDs on {@link #build()}.
         */
        public Builder canonicalVertexOrder(boolean enabled) {
            this.sortExternalIdsCanonically = enabled;
            return this;
        }

        public int addVertex(String externalId) {
            Objects.requireNonNull(externalId, "externalId");
            String trimmed = externalId.trim();
            if (trimmed.isEmpty()) {
                throw new IllegalArgumentException("Vertex externalId must not be blank");
            }
            return idToIndex.computeIfAbsent(trimmed, id -> {
                int idx = indexToId.size();
                indexToId.add(id);
                return idx;
            });
        }

        public Builder addEdge(String sourceId, String targetId) {
            return addEdge(sourceId, targetId, "RELATIONSHIP", null, null, null);
        }

        public Builder addEdge(
                String sourceId,
                String targetId,
                String relationshipType,
                Byte edgeSign,
                Double weight,
                Long eventStep
        ) {
            int u = addVertex(sourceId);
            int v = addVertex(targetId);
            rawEdgeCount++;
            if (u == v) {
                selfLoopRejectedCount++;
                return this;
            }
            edges.add(new GraphEdgeRecord(u, v, relationshipType, edgeSign, weight, eventStep));
            return this;
        }

        public AdjacencyListGraph build() {
            int vCount = indexToId.size();
            String[] finalIds;
            Map<String, Integer> finalMap;
            int[] remap = null;

            if (sortExternalIdsCanonically && vCount > 1) {
                finalIds = indexToId.toArray(new String[0]);
                Arrays.sort(finalIds, Comparator.naturalOrder());
                finalMap = new HashMap<>(Math.max(16, (int) (vCount / 0.75f) + 1));
                for (int i = 0; i < vCount; i++) {
                    finalMap.put(finalIds[i], i);
                }
                remap = new int[vCount];
                for (int oldIdx = 0; oldIdx < vCount; oldIdx++) {
                    remap[oldIdx] = finalMap.get(indexToId.get(oldIdx));
                }
            } else {
                finalIds = indexToId.toArray(new String[0]);
                finalMap = new HashMap<>(idToIndex);
            }

            List<Set<Integer>> undirSets = new ArrayList<>(vCount);
            List<Set<Integer>> dirSets = directionality == GraphDirectionality.DIRECTED
                    ? new ArrayList<>(vCount)
                    : null;
            for (int i = 0; i < vCount; i++) {
                undirSets.add(new HashSet<>());
                if (dirSets != null) {
                    dirSets.add(new HashSet<>());
                }
            }

            int[] validSrc = new int[edges.size()];
            int[] validTgt = new int[edges.size()];
            int cursor = 0;
            List<GraphEdgeRecord> finalRecords = new ArrayList<>(edges.size());
            for (GraphEdgeRecord rec : edges) {
                int u = remap != null ? remap[rec.sourceIndex()] : rec.sourceIndex();
                int v = remap != null ? remap[rec.targetIndex()] : rec.targetIndex();
                undirSets.get(u).add(v);
                undirSets.get(v).add(u);
                if (dirSets != null) {
                    dirSets.get(u).add(v);
                }
                validSrc[cursor] = u;
                validTgt[cursor] = v;
                cursor++;
                finalRecords.add(remap != null
                        ? new GraphEdgeRecord(u, v, rec.relationshipType(), rec.edgeSign(), rec.weight(), rec.eventStep())
                        : rec);
            }

            int[][] undirAdj = new int[vCount][];
            int[][] dirAdj = dirSets != null ? new int[vCount][] : null;
            int stubCount = 0;
            for (int i = 0; i < vCount; i++) {
                undirAdj[i] = toSortedIntArray(undirSets.get(i));
                stubCount += undirAdj[i].length;
                if (dirAdj != null) {
                    dirAdj[i] = toSortedIntArray(dirSets.get(i));
                }
            }

            int uniqueUndirectedEdges = stubCount / 2;
            int validRawEdges = rawEdgeCount - selfLoopRejectedCount;
            int duplicateOrCollapsed = validRawEdges - uniqueUndirectedEdges;
            ProjectionMode mode = directionality == GraphDirectionality.DIRECTED
                    ? ProjectionMode.UNDIRECTED_PROJECTION
                    : ProjectionMode.NATIVE_UNDIRECTED;

            return new AdjacencyListGraph(
                    directionality,
                    mode,
                    finalIds,
                    Collections.unmodifiableMap(finalMap),
                    undirAdj,
                    dirAdj,
                    validSrc,
                    validTgt,
                    finalRecords,
                    uniqueUndirectedEdges,
                    rawEdgeCount,
                    duplicateOrCollapsed,
                    selfLoopRejectedCount
            );
        }

        private static int[] toSortedIntArray(Set<Integer> set) {
            int[] arr = new int[set.size()];
            int idx = 0;
            for (int val : set) {
                arr[idx++] = val;
            }
            Arrays.sort(arr);
            return arr;
        }
    }
}
