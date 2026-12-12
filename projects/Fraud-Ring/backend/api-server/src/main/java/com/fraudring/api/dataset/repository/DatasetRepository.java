package com.fraudring.api.dataset.repository;

import com.fraudring.api.dataset.model.DatasetEntity;
import com.fraudring.api.dataset.model.DatasetOriginCategory;
import com.fraudring.api.dataset.model.DatasetStatus;
import com.fraudring.api.dataset.model.GraphProfile;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface DatasetRepository extends JpaRepository<DatasetEntity, UUID> {
    Optional<DatasetEntity> findBySlug(String slug);
    boolean existsBySlug(String slug);

    @Query("""
            SELECT d FROM DatasetEntity d
             WHERE (:originCategory IS NULL OR d.originCategory = :originCategory)
               AND (:graphProfile IS NULL OR d.graphProfile = :graphProfile)
               AND (:status IS NULL OR d.status = :status)
               AND (:searchPattern IS NULL OR LOWER(d.name) LIKE :searchPattern OR LOWER(d.slug) LIKE :searchPattern)
            """)
    Page<DatasetEntity> search(
            @Param("originCategory") DatasetOriginCategory originCategory,
            @Param("graphProfile") GraphProfile graphProfile,
            @Param("status") DatasetStatus status,
            @Param("searchPattern") String searchPattern,
            Pageable pageable
    );
}
