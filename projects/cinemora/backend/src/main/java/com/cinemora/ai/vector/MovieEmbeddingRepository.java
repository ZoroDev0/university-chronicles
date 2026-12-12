package com.cinemora.ai.vector;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface MovieEmbeddingRepository extends JpaRepository<MovieEmbedding, Long> {

    List<MovieEmbedding> findByEmbeddingModel(String embeddingModel);

    @Modifying
    @Query("delete from MovieEmbedding e where e.movieId = :movieId")
    void deleteByMovieId(Long movieId);

    @Modifying
    @Query("delete from MovieEmbedding e where e.embeddingModel <> :model")
    int deleteOtherModels(String model);

    long countByEmbeddingModel(String embeddingModel);
}
