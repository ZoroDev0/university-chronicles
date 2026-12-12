package com.cinemora.movie;

import java.util.Collection;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface MovieRepository extends JpaRepository<Movie, Long>, JpaSpecificationExecutor<Movie> {

    List<Movie> findByFeaturedTrueOrderByPopularityDesc();

    List<Movie> findByTrendingTrueOrderByPopularityDesc(Pageable pageable);

    @Query("select m from Movie m order by (m.popularity + m.viewCount) desc, m.rating desc")
    List<Movie> findPopular(Pageable pageable);

    List<Movie> findAllByOrderByCreatedAtDesc(Pageable pageable);

    List<Movie> findByIdIn(Collection<Long> ids);

    @Query("select distinct m from Movie m join m.genres g where g.id in :genreIds and m.id not in :excludeIds")
    List<Movie> findByAnyGenre(Collection<Long> genreIds, Collection<Long> excludeIds);

    @Modifying
    @Query("update Movie m set m.viewCount = m.viewCount + 1 where m.id = :id")
    void incrementViews(Long id);
}
