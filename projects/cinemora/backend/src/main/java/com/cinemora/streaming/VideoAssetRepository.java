package com.cinemora.streaming;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VideoAssetRepository extends JpaRepository<VideoAsset, Long> {

    List<VideoAsset> findByMovieIdOrderBySortOrderAscIdAsc(Long movieId);
}
