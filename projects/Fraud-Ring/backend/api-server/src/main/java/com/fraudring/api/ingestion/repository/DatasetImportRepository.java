package com.fraudring.api.ingestion.repository;

import com.fraudring.api.ingestion.model.DatasetImportEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface DatasetImportRepository extends JpaRepository<DatasetImportEntity, UUID> {
    List<DatasetImportEntity> findByDatasetIdOrderByStartedAtDesc(UUID datasetId);
}
