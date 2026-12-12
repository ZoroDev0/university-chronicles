package com.fraudring.api.experiment.repository;

import com.fraudring.api.experiment.model.BenchmarkRunEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface BenchmarkRunRepository extends JpaRepository<BenchmarkRunEntity, Long> {
    List<BenchmarkRunEntity> findByExperimentIdOrderByAlgorithmAscRepetitionNumberAsc(UUID experimentId);
}
