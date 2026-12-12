package com.fraudring.api.experiment.repository;

import com.fraudring.api.experiment.model.ExperimentEntity;
import com.fraudring.api.experiment.model.ExperimentStatus;
import com.fraudring.api.experiment.model.ExperimentType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ExperimentRepository extends JpaRepository<ExperimentEntity, UUID> {
    List<ExperimentEntity> findByDatasetIdOrderByCreatedAtDesc(UUID datasetId);
    List<ExperimentEntity> findByStatusIn(Collection<ExperimentStatus> statuses);
    Page<ExperimentEntity> findByExperimentTypeOrderByCreatedAtDesc(ExperimentType experimentType, Pageable pageable);
    Optional<ExperimentEntity> findFirstByDatasetIdAndStatusAndComponentCountIsNotNullOrderByCompletedAtDesc(
            UUID datasetId, ExperimentStatus status);
    Optional<ExperimentEntity> findFirstByOrderByCreatedAtDesc();
    Optional<ExperimentEntity> findFirstByExperimentTypeOrderByCreatedAtDesc(ExperimentType experimentType);
}
