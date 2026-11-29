package com.chopper.repository;

import com.chopper.entity.MlModel;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MlModelRepository extends JpaRepository<MlModel, Long> {

    Optional<MlModel> findByName(String name);

    @EntityGraph(attributePaths = "versions")
    List<MlModel> findAllByOrderByIdAsc();
}
