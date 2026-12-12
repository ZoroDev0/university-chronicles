package com.fraudring.api.graph.repository;

import com.fraudring.api.graph.model.GraphNodeEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface GraphNodeRepository extends JpaRepository<GraphNodeEntity, Long> {
    List<GraphNodeEntity> findByDatasetIdOrderByNodeIndexAsc(UUID datasetId);
    Optional<GraphNodeEntity> findByDatasetIdAndExternalId(UUID datasetId, String externalId);
    long countByDatasetId(UUID datasetId);
}
