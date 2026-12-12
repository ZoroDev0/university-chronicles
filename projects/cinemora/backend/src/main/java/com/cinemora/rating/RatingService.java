package com.cinemora.rating;

import com.cinemora.movie.Movie;
import com.cinemora.movie.MovieService;
import com.cinemora.user.UserRepository;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RatingService {

    public record RatingRequest(@NotNull @Min(1) @Max(5) Integer score) {}

    public record RatingSummary(Long movieId, Integer myScore, double averageScore, long ratingCount) {}

    private final RatingRepository ratings;
    private final MovieService movies;
    private final UserRepository users;

    public RatingService(RatingRepository ratings, MovieService movies, UserRepository users) {
        this.ratings = ratings;
        this.movies = movies;
        this.users = users;
    }

    @Transactional
    public RatingSummary rate(Long userId, Long movieId, int score) {
        Movie movie = movies.require(movieId);
        ratings.findByUserIdAndMovieId(userId, movieId)
                .ifPresentOrElse(r -> r.setScore(score),
                        () -> ratings.save(new Rating(users.getReferenceById(userId), movie, score)));
        ratings.flush();
        return summary(userId, movieId);
    }

    @Transactional(readOnly = true)
    public RatingSummary summary(Long userId, Long movieId) {
        movies.require(movieId);
        Integer mine = ratings.findByUserIdAndMovieId(userId, movieId).map(Rating::getScore).orElse(null);
        Object[] agg = unwrap(ratings.aggregate(movieId));
        double avg = ((Number) agg[0]).doubleValue();
        long count = ((Number) agg[1]).longValue();
        return new RatingSummary(movieId, mine, Math.round(avg * 10) / 10.0, count);
    }

    @Transactional
    public void remove(Long userId, Long movieId) {
        ratings.findByUserIdAndMovieId(userId, movieId).ifPresent(ratings::delete);
    }

    /** Some JPA providers wrap a single multi-select row in an outer array. */
    private static Object[] unwrap(Object[] row) {
        if (row.length == 1 && row[0] instanceof Object[] inner) {
            return inner;
        }
        return row;
    }
}
