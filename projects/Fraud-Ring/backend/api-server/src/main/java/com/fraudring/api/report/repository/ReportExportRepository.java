package com.fraudring.api.report.repository;

import com.fraudring.api.report.model.ReportExportEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ReportExportRepository extends JpaRepository<ReportExportEntity, UUID> {
    Page<ReportExportEntity> findAllByOrderByCreatedAtDesc(Pageable pageable);
}
