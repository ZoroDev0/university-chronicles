package com.cinemora.history;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface PlaybackProgressRepository extends JpaRepository<PlaybackProgress, Long> {

    Optional<PlaybackProgress> findByUserIdAndMovieId(Long userId, Long movieId);

    @Query("""
            select p from PlaybackProgress p join fetch p.movie
            where p.user.id = :userId and p.completed = false and p.positionSeconds >= :minPosition
            order by p.updatedAt desc""")
    List<PlaybackProgress> findContinueWatching(Long userId, int minPosition);

    void deleteByUserIdAndMovieId(Long userId, Long movieId);
}
