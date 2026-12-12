package com.chopper.repository;

import com.chopper.entity.PredictionRecord;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface PredictionRecordRepository extends JpaRepository<PredictionRecord, Long> {

    Page<PredictionRecord> findAllByOrderByCreatedAtDesc(Pageable pageable);

    long countByPredictedClass(short predictedClass);

    @Query("select p.modelName as modelName, count(p) as total from PredictionRecord p group by p.modelName")
    List<ModelCount> countByModel();

    interface ModelCount {
        String getModelName();

        long getTotal();
    }
}
