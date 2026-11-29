package com.cinemora.history;

import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface WatchHistoryRepository extends JpaRepository<WatchHistoryEntry, Long> {

    @Query(value = "select h from WatchHistoryEntry h join fetch h.movie where h.user.id = :userId order by h.startedAt desc, h.id desc",
            countQuery = "select count(h) from WatchHistoryEntry h where h.user.id = :userId")
    Page<WatchHistoryEntry> findForUser(Long userId, Pageable pageable);

    Optional<WatchHistoryEntry> findFirstByUserIdAndMovieIdOrderByStartedAtDescIdDesc(Long userId, Long movieId);

    @Query("select h.movie.id from WatchHistoryEntry h where h.user.id = :userId group by h.movie.id order by max(h.startedAt) desc")
    List<Long> findRecentMovieIds(Long userId, Pageable pageable);

    @Query("select h.movie.id, count(h) from WatchHistoryEntry h group by h.movie.id order by count(h) desc")
    List<Object[]> countViewsPerMovie(Pageable pageable);

    @Modifying
    @Query("delete from WatchHistoryEntry h where h.user.id = :userId")
    void deleteAllForUser(Long userId);
}
