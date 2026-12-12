package com.fraudring.jmh;

import com.fraudring.core.algorithm.DisjointSetUnion;
import com.fraudring.core.algorithm.IterativeBfs;
import com.fraudring.core.algorithm.IterativeDfs;
import com.fraudring.core.generator.DeterministicGraphGenerator;
import com.fraudring.core.generator.SyntheticGraphConfig;
import com.fraudring.core.generator.TopologyType;
import com.fraudring.core.model.AdjacencyListGraph;
import com.fraudring.core.model.GraphDirectionality;
import org.openjdk.jmh.annotations.*;
import org.openjdk.jmh.infra.Blackhole;

import java.util.Arrays;
import java.util.concurrent.TimeUnit;

/**
 * JMH benchmark comparing incremental edge insertion via {@link DisjointSetUnion}
 * against repeated graph reconstruction + {@link IterativeDfs} / {@link IterativeBfs}.
 *
 * <p>Edge stream preparation occurs exclusively in {@code @Setup(Level.Trial)} so only
 * incremental update vs. recomputation costs are measured.
 */
@BenchmarkMode(Mode.AverageTime)
@OutputTimeUnit(TimeUnit.MICROSECONDS)
@Warmup(iterations = 2, time = 1, timeUnit = TimeUnit.SECONDS)
@Measurement(iterations = 5, time = 1, timeUnit = TimeUnit.SECONDS)
@Fork(value = 1, jvmArgs = {"-Xms512m", "-Xmx2g"})
@State(Scope.Benchmark)
public class IncrementalConnectivityBenchmark {

    @Param({"200", "1000"})
    public int vertexCount;

    @Param({"50"})
    public int incrementalEdgeBatchCount;

    private int[] edgeSources;
    private int[] edgeTargets;
    private IterativeDfs dfs;
    private IterativeBfs bfs;

    @Setup(Level.Trial)
    public void prepareEdgeStream() {
        SyntheticGraphConfig config = new SyntheticGraphConfig(
                "JMH-Incremental-V" + vertexCount,
                vertexCount,
                Math.max(incrementalEdgeBatchCount, vertexCount),
                77L,
                TopologyType.SPARSE_RANDOM,
                0,
                0.0,
                0.0,
                null
        );
        AdjacencyListGraph sample = DeterministicGraphGenerator.generate(config);
        int count = Math.min(incrementalEdgeBatchCount, sample.validEdgeRecordCount());
        edgeSources = new int[count];
        edgeTargets = new int[count];
        for (int i = 0; i < count; i++) {
            edgeSources[i] = sample.edgeSource(i);
            edgeTargets[i] = sample.edgeTarget(i);
        }
        dfs = new IterativeDfs();
        bfs = new IterativeBfs();
    }

    @Benchmark
    public void dsuIncrementalInsertions(Blackhole bh) {
        DisjointSetUnion dsu = DisjointSetUnion.create(vertexCount);
        for (int i = 0; i < edgeSources.length; i++) {
            dsu.union(edgeSources[i], edgeTargets[i]);
        }
        bh.consume(dsu.componentCount());
    }

    @Benchmark
    public void dfsRebuildPerEdge(Blackhole bh) {
        int lastCount = vertexCount;
        for (int i = 0; i < edgeSources.length; i++) {
            AdjacencyListGraph rebuilt = AdjacencyListGraph.fromIndexedEdges(
                    vertexCount,
                    Arrays.copyOf(edgeSources, i + 1),
                    Arrays.copyOf(edgeTargets, i + 1),
                    GraphDirectionality.UNDIRECTED
            );
            lastCount = dfs.execute(rebuilt).partition().componentCount();
        }
        bh.consume(lastCount);
    }

    @Benchmark
    public void bfsRebuildPerEdge(Blackhole bh) {
        int lastCount = vertexCount;
        for (int i = 0; i < edgeSources.length; i++) {
            AdjacencyListGraph rebuilt = AdjacencyListGraph.fromIndexedEdges(
                    vertexCount,
                    Arrays.copyOf(edgeSources, i + 1),
                    Arrays.copyOf(edgeTargets, i + 1),
                    GraphDirectionality.UNDIRECTED
            );
            lastCount = bfs.execute(rebuilt).partition().componentCount();
        }
        bh.consume(lastCount);
    }
}
