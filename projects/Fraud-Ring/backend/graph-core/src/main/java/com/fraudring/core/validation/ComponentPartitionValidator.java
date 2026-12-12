package com.fraudring.core.validation;

import com.fraudring.core.algorithm.AlgorithmResult;
import com.fraudring.core.algorithm.AlgorithmType;
import com.fraudring.core.model.AdjacencyListGraph;
import com.fraudring.core.model.ComponentPartition;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Independent mathematical validator verifying all connected-component correctness invariants:
 * <ol>
 *   <li>Every vertex belongs to exactly one component.</li>
 *   <li>Both endpoints of every edge belong to the same component.</li>
 *   <li>Every vertex in a component is mutually reachable within that component.</li>
 *   <li>Isolated vertices (degree 0) form singleton components of size 1.</li>
 *   <li>All executed algorithms produce equivalent normalized vertex-set partitions.</li>
 *   <li>Adding an edge cannot increase component count; duplicate edges cannot alter connectivity.</li>
 * </ol>
 */
public final class ComponentPartitionValidator {

    private ComponentPartitionValidator() {
    }

    /**
     * Validates a single {@link ComponentPartition} against {@code graph}.
     */
    public static ValidationReport validatePartition(AdjacencyListGraph graph, ComponentPartition partition) {
        Objects.requireNonNull(graph, "graph");
        Objects.requireNonNull(partition, "partition");

        List<String> violations = new ArrayList<>();
        int n = graph.vertexCount();

        // Invariant 1: Every vertex belongs to exactly one component
        boolean everyVertexOnce = true;
        if (partition.vertexCount() != n) {
            everyVertexOnce = false;
            violations.add("Partition vertex count (" + partition.vertexCount() + ") != graph vertex count (" + n + ")");
        } else {
            boolean[] seenVertex = new boolean[n];
            int totalListed = 0;
            for (int[] comp : partition.components()) {
                for (int v : comp) {
                    if (v < 0 || v >= n) {
                        everyVertexOnce = false;
                        violations.add("Out-of-range vertex index in component: " + v);
                    } else if (seenVertex[v]) {
                        everyVertexOnce = false;
                        violations.add("Vertex " + v + " appears in more than one component");
                    } else {
                        seenVertex[v] = true;
                        totalListed++;
                    }
                }
            }
            if (totalListed != n) {
                everyVertexOnce = false;
                violations.add("Total partitioned vertices (" + totalListed + ") != V (" + n + ")");
            }
        }

        // Invariant 2: Both endpoints of every edge belong to the same component
        boolean endpointsMatch = true;
        if (everyVertexOnce) {
            for (int u = 0; u < n; u++) {
                int cu = partition.componentIdOf(u);
                for (int v : graph.undirectedNeighbors(u)) {
                    if (partition.componentIdOf(v) != cu) {
                        endpointsMatch = false;
                        violations.add("Edge (" + u + ", " + v + ") crosses components " + cu + " and " + partition.componentIdOf(v));
                        break;
                    }
                }
                if (!endpointsMatch) {
                    break;
                }
            }
        } else {
            endpointsMatch = false;
        }

        // Invariant 3: Every vertex in a component is reachable from every other vertex in that component
        // (In an undirected graph, verifying all members of component C are reachable from C[0] proves
        // mutual reachability by symmetry & transitivity.)
        boolean internallyReachable = true;
        if (everyVertexOnce && endpointsMatch) {
            boolean[] visited = new boolean[n];
            int[] queue = new int[n];
            for (int cid = 0; cid < partition.componentCount(); cid++) {
                int[] members = partition.components().get(cid);
                if (members.length <= 1) {
                    continue;
                }
                int head = 0;
                int tail = 0;
                visited[members[0]] = true;
                queue[tail++] = members[0];
                int reachedInComponent = 0;
                while (head < tail) {
                    int u = queue[head++];
                    reachedInComponent++;
                    for (int w : graph.undirectedNeighbors(u)) {
                        if (!visited[w]) {
                            visited[w] = true;
                            queue[tail++] = w;
                        }
                    }
                }
                if (reachedInComponent != members.length) {
                    internallyReachable = false;
                    violations.add("Component " + cid + " has size " + members.length
                            + " but only " + reachedInComponent + " vertices are reachable from vertex " + members[0]);
                    break;
                }
            }
        } else {
            internallyReachable = false;
        }

        // Invariant 4: Isolated vertices (degree 0) form singleton components of size 1
        boolean isolatedSingletons = true;
        if (everyVertexOnce) {
            for (int u = 0; u < n; u++) {
                if (graph.undirectedDegree(u) == 0) {
                    int cid = partition.componentIdOf(u);
                    int size = partition.components().get(cid).length;
                    if (size != 1) {
                        isolatedSingletons = false;
                        violations.add("Isolated vertex " + u + " belongs to non-singleton component of size " + size);
                        break;
                    }
                }
            }
        } else {
            isolatedSingletons = false;
        }

        boolean valid = everyVertexOnce && endpointsMatch && internallyReachable && isolatedSingletons;
        return new ValidationReport(
                valid,
                everyVertexOnce,
                endpointsMatch,
                internallyReachable,
                isolatedSingletons,
                true,
                violations
        );
    }

    /**
     * Validates every algorithm's partition against graph invariants AND verifies that
     * all executed algorithms produced identical canonical vertex-set partitions.
     */
    public static ValidationReport validateAllEquivalent(
            AdjacencyListGraph graph,
            Map<AlgorithmType, AlgorithmResult> results
    ) {
        Objects.requireNonNull(graph, "graph");
        Objects.requireNonNull(results, "results");
        if (results.isEmpty()) {
            throw new IllegalArgumentException("At least one algorithm result is required for validation");
        }

        List<String> violations = new ArrayList<>();
        boolean everyVertexOnce = true;
        boolean endpointsMatch = true;
        boolean internallyReachable = true;
        boolean isolatedSingletons = true;
        boolean allEquivalent = true;

        AlgorithmType referenceType = null;
        ComponentPartition referencePartition = null;

        for (Map.Entry<AlgorithmType, AlgorithmResult> entry : results.entrySet()) {
            AlgorithmType type = entry.getKey();
            ComponentPartition partition = entry.getValue().partition();

            ValidationReport single = validatePartition(graph, partition);
            everyVertexOnce &= single.everyVertexInExactlyOneComponent();
            endpointsMatch &= single.allEdgeEndpointsShareComponent();
            internallyReachable &= single.everyComponentInternallyReachable();
            isolatedSingletons &= single.isolatedVerticesAreSingletons();
            for (String v : single.violations()) {
                violations.add("[" + type + "] " + v);
            }

            if (referencePartition == null) {
                referenceType = type;
                referencePartition = partition;
            } else if (!referencePartition.hasEquivalentPartition(partition)) {
                allEquivalent = false;
                violations.add("Partition mismatch between " + referenceType + " (components="
                        + referencePartition.componentCount() + ", sizes="
                        + Arrays.toString(referencePartition.sortedComponentSizesDescending())
                        + ") and " + type + " (components=" + partition.componentCount() + ", sizes="
                        + Arrays.toString(partition.sortedComponentSizesDescending()) + ")");
            }
        }

        boolean valid = everyVertexOnce && endpointsMatch && internallyReachable
                && isolatedSingletons && allEquivalent;
        return new ValidationReport(
                valid,
                everyVertexOnce,
                endpointsMatch,
                internallyReachable,
                isolatedSingletons,
                allEquivalent,
                violations
        );
    }

    /**
     * Invariant 5: Adding an edge can never increase the number of connected components.
     */
    public static boolean isEdgeAdditionMonotonic(ComponentPartition before, ComponentPartition after) {
        Objects.requireNonNull(before, "before");
        Objects.requireNonNull(after, "after");
        return before.vertexCount() == after.vertexCount()
                && after.componentCount() <= before.componentCount()
                && after.componentCount() >= before.componentCount() - 1;
    }

    /**
     * Invariant 6: Adding duplicate or reverse edges cannot change the normalized partition.
     */
    public static boolean isDuplicateEdgeInvariant(ComponentPartition withoutDuplicates, ComponentPartition withDuplicates) {
        Objects.requireNonNull(withoutDuplicates, "withoutDuplicates");
        Objects.requireNonNull(withDuplicates, "withDuplicates");
        return withoutDuplicates.hasEquivalentPartition(withDuplicates);
    }
}
