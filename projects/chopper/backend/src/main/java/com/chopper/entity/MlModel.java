package com.chopper.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "ml_model")
public class MlModel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 64)
    private String name;

    @Column(name = "display_name", nullable = false)
    private String displayName;

    @Column(nullable = false)
    private boolean mandatory;

    @Column(name = "explainer_kind", nullable = false)
    private String explainerKind;

    private String notebook;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt = OffsetDateTime.now();

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt = OffsetDateTime.now();

    @OneToMany(mappedBy = "model", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("version DESC")
    private List<ModelVersion> versions = new ArrayList<>();

    protected MlModel() {
    }

    public MlModel(String name) {
        this.name = name;
    }

    @PreUpdate
    void touch() {
        updatedAt = OffsetDateTime.now();
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getDisplayName() { return displayName; }
    public void setDisplayName(String displayName) { this.displayName = displayName; }
    public boolean isMandatory() { return mandatory; }
    public void setMandatory(boolean mandatory) { this.mandatory = mandatory; }
    public String getExplainerKind() { return explainerKind; }
    public void setExplainerKind(String explainerKind) { this.explainerKind = explainerKind; }
    public String getNotebook() { return notebook; }
    public void setNotebook(String notebook) { this.notebook = notebook; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public List<ModelVersion> getVersions() { return versions; }
}
