package com.fraudring.api.ingestion.repository;

import com.fraudring.api.ingestion.model.ImportErrorEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ImportErrorRepository extends JpaRepository<ImportErrorEntity, Long> {
    Page<ImportErrorEntity> findByDatasetImportIdOrderByRowNumberAsc(UUID importId, Pageable pageable);
    long countByDatasetImportId(UUID importId);
    void deleteByDatasetImportId(UUID importId);
}
