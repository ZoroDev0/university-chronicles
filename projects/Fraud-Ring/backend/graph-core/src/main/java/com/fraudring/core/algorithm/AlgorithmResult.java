package com.fraudring.core.algorithm;

import com.fraudring.core.model.ComponentPartition;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;

/**
 * Immutable outcome of executing a connected-component algorithm on an {@code AdjacencyListGraph}.
 */
public final class AlgorithmResult {

    private final ComponentPartition partition;
    private final ExecutionMetrics metrics;
    private final int[] traversalOrder;
    private final List<TraceEvent> traceEvents;

    public AlgorithmResult(
            ComponentPartition partition,
            ExecutionMetrics metrics,
            int[] traversalOrder,
            List<TraceEvent> traceEvents
    ) {
        this.partition = partition;
        this.metrics = metrics;
        this.traversalOrder = traversalOrder != null ? traversalOrder : new int[0];
        this.traceEvents = traceEvents != null ? Collections.unmodifiableList(traceEvents) : List.of();
    }

    public ComponentPartition partition() {
        return partition;
    }

    public ExecutionMetrics metrics() {
        return metrics;
    }

    public int[] traversalOrderCopy() {
        return Arrays.copyOf(traversalOrder, traversalOrder.length);
    }

    public List<TraceEvent> traceEvents() {
        return traceEvents;
    }
}
