package com.chopper.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "experiment")
public class Experiment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "exp_key", nullable = false, unique = true, length = 64)
    private String key;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false)
    private boolean available;

    @Column(name = "synced_at", nullable = false)
    private OffsetDateTime syncedAt = OffsetDateTime.now();

    @OneToMany(mappedBy = "experiment", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC")
    private List<ExperimentResult> results = new ArrayList<>();

    protected Experiment() {
    }

    public Experiment(String key) {
        this.key = key;
    }

    public void replaceFindings(List<String> findings) {
        // update in place by position (avoids unique-key clashes on re-sync)
        results.removeIf(r -> r.getPosition() >= findings.size());
        for (int i = 0; i < findings.size(); i++) {
            if (i < results.size()) {
                results.get(i).setFinding(findings.get(i));
            } else {
                results.add(new ExperimentResult(this, i, findings.get(i)));
            }
        }
    }

    public Long getId() { return id; }
    public String getKey() { return key; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public boolean isAvailable() { return available; }
    public void setAvailable(boolean available) { this.available = available; }
    public OffsetDateTime getSyncedAt() { return syncedAt; }
    public void setSyncedAt(OffsetDateTime syncedAt) { this.syncedAt = syncedAt; }
    public List<ExperimentResult> getResults() { return results; }
}
