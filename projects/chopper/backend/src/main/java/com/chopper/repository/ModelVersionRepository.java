package com.chopper.repository;

import com.chopper.entity.MlModel;
import com.chopper.entity.ModelVersion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ModelVersionRepository extends JpaRepository<ModelVersion, Long> {

    Optional<ModelVersion> findByModelAndVersion(MlModel model, String version);

    Optional<ModelVersion> findFirstByDefaultModelTrue();
}
