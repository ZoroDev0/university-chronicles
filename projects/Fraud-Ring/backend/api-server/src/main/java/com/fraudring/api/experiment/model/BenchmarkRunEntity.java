package com.fraudring.api.experiment.model;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "benchmark_runs")
public class BenchmarkRunEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "experiment_id", nullable = false)
    private ExperimentEntity experiment;

    @Column(name = "algorithm", nullable = false, length = 32)
    private String algorithm;

    @Column(name = "repetition_number", nullable = false)
    private int repetitionNumber;

    @Column(name = "is_warmup", nullable = false)
    private boolean warmup;

    @Column(name = "vertex_count", nullable = false)
    private int vertexCount;

    @Column(name = "edge_count", nullable = false)
    private int edgeCount;

    @Column(name = "component_count", nullable = false)
    private int componentCount;

    @Column(name = "execution_time_ns", nullable = false)
    private long executionTimeNs;

    @Column(name = "allocated_bytes")
    private Long allocatedBytes;

    @Column(name = "estimated_structure_bytes")
    private Long estimatedStructureBytes;

    @Column(name = "memory_measurement_method", nullable = false, length = 64)
    private String memoryMeasurementMethod;

    @Column(name = "visited_vertices")
    private Long visitedVertices;

    @Column(name = "examined_edges")
    private Long examinedEdges;

    @Column(name = "queue_or_stack_ops")
    private Long queueOrStackOps;

    @Column(name = "dsu_find_ops")
    private Long dsuFindOps;

    @Column(name = "dsu_union_ops")
    private Long dsuUnionOps;

    @Column(name = "dsu_successful_unions")
    private Long dsuSuccessfulUnions;

    @Column(name = "dsu_redundant_unions")
    private Long dsuRedundantUnions;

    @Column(name = "correctness_passed", nullable = false)
    private boolean correctnessPassed;

    @Column(name = "recorded_at", nullable = false, updatable = false)
    private Instant recordedAt = Instant.now();

    public Long getId() { return id; }
    public ExperimentEntity getExperiment() { return experiment; }
    public void setExperiment(ExperimentEntity experiment) { this.experiment = experiment; }
    public String getAlgorithm() { return algorithm; }
    public void setAlgorithm(String algorithm) { this.algorithm = algorithm; }
    public int getRepetitionNumber() { return repetitionNumber; }
    public void setRepetitionNumber(int repetitionNumber) { this.repetitionNumber = repetitionNumber; }
    public boolean isWarmup() { return warmup; }
    public void setWarmup(boolean warmup) { this.warmup = warmup; }
    public int getVertexCount() { return vertexCount; }
    public void setVertexCount(int vertexCount) { this.vertexCount = vertexCount; }
    public int getEdgeCount() { return edgeCount; }
    public void setEdgeCount(int edgeCount) { this.edgeCount = edgeCount; }
    public int getComponentCount() { return componentCount; }
    public void setComponentCount(int componentCount) { this.componentCount = componentCount; }
    public long getExecutionTimeNs() { return executionTimeNs; }
    public void setExecutionTimeNs(long executionTimeNs) { this.executionTimeNs = executionTimeNs; }
    public Long getAllocatedBytes() { return allocatedBytes; }
    public void setAllocatedBytes(Long allocatedBytes) { this.allocatedBytes = allocatedBytes; }
    public Long getEstimatedStructureBytes() { return estimatedStructureBytes; }
    public void setEstimatedStructureBytes(Long estimatedStructureBytes) { this.estimatedStructureBytes = estimatedStructureBytes; }
    public String getMemoryMeasurementMethod() { return memoryMeasurementMethod; }
    public void setMemoryMeasurementMethod(String memoryMeasurementMethod) { this.memoryMeasurementMethod = memoryMeasurementMethod; }
    public Long getVisitedVertices() { return visitedVertices; }
    public void setVisitedVertices(Long visitedVertices) { this.visitedVertices = visitedVertices; }
    public Long getExaminedEdges() { return examinedEdges; }
    public void setExaminedEdges(Long examinedEdges) { this.examinedEdges = examinedEdges; }
    public Long getQueueOrStackOps() { return queueOrStackOps; }
    public void setQueueOrStackOps(Long queueOrStackOps) { this.queueOrStackOps = queueOrStackOps; }
    public Long getDsuFindOps() { return dsuFindOps; }
    public void setDsuFindOps(Long dsuFindOps) { this.dsuFindOps = dsuFindOps; }
    public Long getDsuUnionOps() { return dsuUnionOps; }
    public void setDsuUnionOps(Long dsuUnionOps) { this.dsuUnionOps = dsuUnionOps; }
    public Long getDsuSuccessfulUnions() { return dsuSuccessfulUnions; }
    public void setDsuSuccessfulUnions(Long dsuSuccessfulUnions) { this.dsuSuccessfulUnions = dsuSuccessfulUnions; }
    public Long getDsuRedundantUnions() { return dsuRedundantUnions; }
    public void setDsuRedundantUnions(Long dsuRedundantUnions) { this.dsuRedundantUnions = dsuRedundantUnions; }
    public boolean isCorrectnessPassed() { return correctnessPassed; }
    public void setCorrectnessPassed(boolean correctnessPassed) { this.correctnessPassed = correctnessPassed; }
    public Instant getRecordedAt() { return recordedAt; }
}
