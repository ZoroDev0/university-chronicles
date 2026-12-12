package com.chopper.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "experiment_result", uniqueConstraints = @UniqueConstraint(columnNames = {"experiment_id", "position"}))
public class ExperimentResult {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "experiment_id")
    private Experiment experiment;

    @Column(nullable = false)
    private int position;

    @Column(nullable = false, columnDefinition = "text")
    private String finding;

    protected ExperimentResult() {
    }

    public ExperimentResult(Experiment experiment, int position, String finding) {
        this.experiment = experiment;
        this.position = position;
        this.finding = finding;
    }

    public Long getId() { return id; }
    public int getPosition() { return position; }
    public String getFinding() { return finding; }
    public void setFinding(String finding) { this.finding = finding; }
}
