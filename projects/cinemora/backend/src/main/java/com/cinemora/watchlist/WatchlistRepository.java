package com.cinemora.watchlist;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface WatchlistRepository extends JpaRepository<WatchlistItem, Long> {

    @Query("select w from WatchlistItem w join fetch w.movie where w.user.id = :userId order by w.createdAt desc, w.id desc")
    List<WatchlistItem> findForUser(Long userId);

    @Query("select w.movie.id from WatchlistItem w where w.user.id = :userId")
    List<Long> findMovieIds(Long userId);

    Optional<WatchlistItem> findByUserIdAndMovieId(Long userId, Long movieId);

    boolean existsByUserIdAndMovieId(Long userId, Long movieId);

    long countByMovieId(Long movieId);
}
