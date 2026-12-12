package com.fraudring.jmh;

import com.fraudring.core.algorithm.AlgorithmResult;
import com.fraudring.core.algorithm.DisjointSetUnion;
import com.fraudring.core.algorithm.IterativeBfs;
import com.fraudring.core.algorithm.IterativeDfs;
import com.fraudring.core.algorithm.RepeatedReachabilityBaseline;
import com.fraudring.core.generator.DeterministicGraphGenerator;
import com.fraudring.core.generator.SyntheticGraphConfig;
import com.fraudring.core.generator.TopologyType;
import com.fraudring.core.model.AdjacencyListGraph;
import org.openjdk.jmh.annotations.*;
import org.openjdk.jmh.infra.Blackhole;

import java.util.concurrent.TimeUnit;

/**
 * OpenJDK JMH microbenchmark suite exercising pure {@code graph-core} connected-component
 * algorithms directly with zero Spring Boot, database, or UI overhead.
 *
 * <p>Timing isolation:
 * Graph generation and adjacency-list construction execute exclusively inside
 * {@code @Setup(Level.Trial)} BEFORE any JMH measurement iteration starts.
 * Each {@code @Benchmark} method times strictly in-memory algorithm execution.
 *
 * <p>Run in Phase 6 with GC allocation profiling enabled:
 * {@code java -jar backend/benchmarks-jmh/target/benchmarks.jar -prof gc -rf csv -rff results.csv}
 */
@BenchmarkMode(Mode.AverageTime)
@OutputTimeUnit(TimeUnit.MICROSECONDS)
@Warmup(iterations = 3, time = 1, timeUnit = TimeUnit.SECONDS)
@Measurement(iterations = 5, time = 1, timeUnit = TimeUnit.SECONDS)
@Fork(value = 1, jvmArgs = {"-Xms512m", "-Xmx2g"})
@State(Scope.Benchmark)
public class ConnectivityAlgorithmsBenchmark {

    @Param({"100", "1000", "10000", "50000", "100000"})
    public int vertexCount;

    @Param({"MIXED_REALISTIC", "MULTIPLE_DISCONNECTED_CLUSTERS", "LONG_CHAIN"})
    public String topologyName;

    @Param({"42"})
    public long seed;

    private AdjacencyListGraph graph;
    private IterativeDfs dfs;
    private IterativeBfs bfs;
    private DisjointSetUnion dsu;
    private RepeatedReachabilityBaseline baseline;

    @Setup(Level.Trial)
    public void buildGraphOncePerTrial() {
        TopologyType topology = TopologyType.valueOf(topologyName);
        int targetEdges = switch (topology) {
            case LONG_CHAIN, STAR -> Math.max(0, vertexCount - 1);
            case ISOLATED_VERTICES -> 0;
            default -> Math.min(vertexCount * 3, (int) Math.min(Integer.MAX_VALUE, ((long) vertexCount * (vertexCount - 1L)) / 2L));
        };
        int clusters = topology == TopologyType.MULTIPLE_DISCONNECTED_CLUSTERS
                ? Math.max(2, Math.min(10, vertexCount / 10))
                : 4;
        double isolatedPct = (topology == TopologyType.LONG_CHAIN) ? 0.0 : 5.0;

        SyntheticGraphConfig config = new SyntheticGraphConfig(
                "JMH-" + topologyName + "-V" + vertexCount,
                vertexCount,
                targetEdges,
                seed,
                topology,
                clusters,
                isolatedPct,
                0.0,
                null
        );
        this.graph = DeterministicGraphGenerator.generate(config);
        this.dfs = new IterativeDfs();
        this.bfs = new IterativeBfs();
        this.dsu = new DisjointSetUnion();
        this.baseline = new RepeatedReachabilityBaseline();
    }

    @Benchmark
    public void dfsConnectedComponents(Blackhole bh) {
        AlgorithmResult result = dfs.execute(graph);
        bh.consume(result.partition().componentCount());
    }

    @Benchmark
    public void bfsConnectedComponents(Blackhole bh) {
        AlgorithmResult result = bfs.execute(graph);
        bh.consume(result.partition().componentCount());
    }

    @Benchmark
    public void dsuConnectedComponents(Blackhole bh) {
        AlgorithmResult result = dsu.execute(graph);
        bh.consume(result.partition().componentCount());
    }

    @Benchmark
    public void baselineSmallGraphOnly(Blackhole bh) {
        // Skip impractical O(V(V+E)) sizes above safety threshold without distorting small-V suites
        if (vertexCount > RepeatedReachabilityBaseline.DEFAULT_MAX_SAFE_VERTICES) {
            bh.consume(-1);
            return;
        }
        AlgorithmResult result = baseline.execute(graph);
        bh.consume(result.partition().componentCount());
    }
}
