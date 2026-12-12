package com.fraudring.api.ingestion.repository;

import com.fraudring.api.ingestion.model.DatasetQualityReportEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface DatasetQualityReportRepository extends JpaRepository<DatasetQualityReportEntity, UUID> {
    Optional<DatasetQualityReportEntity> findByDatasetId(UUID datasetId);
}
