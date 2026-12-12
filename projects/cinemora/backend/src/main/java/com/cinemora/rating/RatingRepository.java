package com.cinemora.rating;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface RatingRepository extends JpaRepository<Rating, Long> {

    Optional<Rating> findByUserIdAndMovieId(Long userId, Long movieId);

    @Query("select coalesce(avg(r.score), 0), count(r) from Rating r where r.movie.id = :movieId")
    Object[] aggregate(Long movieId);
}
