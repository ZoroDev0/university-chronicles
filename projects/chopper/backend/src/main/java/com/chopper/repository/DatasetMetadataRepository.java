package com.chopper.repository;

import com.chopper.entity.DatasetMetadata;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface DatasetMetadataRepository extends JpaRepository<DatasetMetadata, Long> {

    Optional<DatasetMetadata> findByDatasetId(String datasetId);
}
