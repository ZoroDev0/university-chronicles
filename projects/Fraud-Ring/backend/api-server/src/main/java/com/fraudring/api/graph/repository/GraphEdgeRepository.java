package com.fraudring.api.graph.repository;

import com.fraudring.api.graph.model.GraphEdgeEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface GraphEdgeRepository extends JpaRepository<GraphEdgeEntity, Long> {
    List<GraphEdgeEntity> findByDatasetIdOrderByIdAsc(UUID datasetId);
    long countByDatasetId(UUID datasetId);
}
