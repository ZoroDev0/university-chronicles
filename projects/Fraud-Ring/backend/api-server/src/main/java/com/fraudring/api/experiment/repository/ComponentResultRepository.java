package com.fraudring.api.experiment.repository;

import com.fraudring.api.experiment.model.ComponentResultEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ComponentResultRepository extends JpaRepository<ComponentResultEntity, Long> {
    List<ComponentResultEntity> findByExperimentIdOrderByComponentRankAsc(UUID experimentId);
    Page<ComponentResultEntity> findByExperimentIdAndSizeGreaterThanEqualOrderByComponentRankAsc(
            UUID experimentId, int minSize, Pageable pageable);
    Optional<ComponentResultEntity> findByExperimentIdAndComponentRank(UUID experimentId, int componentRank);
}
