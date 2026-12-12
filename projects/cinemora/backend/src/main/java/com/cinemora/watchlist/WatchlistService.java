package com.cinemora.watchlist;

import com.cinemora.movie.Movie;
import com.cinemora.movie.MovieService;
import com.cinemora.user.UserRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WatchlistService {

    private final WatchlistRepository watchlist;
    private final MovieService movies;
    private final UserRepository users;

    public WatchlistService(WatchlistRepository watchlist, MovieService movies, UserRepository users) {
        this.watchlist = watchlist;
        this.movies = movies;
        this.users = users;
    }

    @Transactional(readOnly = true)
    public List<WatchlistEntryDto> list(Long userId) {
        return watchlist.findForUser(userId).stream().map(WatchlistEntryDto::from).toList();
    }

    @Transactional(readOnly = true)
    public List<Long> movieIds(Long userId) {
        return watchlist.findMovieIds(userId);
    }

    /**
     * Idempotent add: adding a movie that is already saved returns the existing entry instead of a duplicate.
     * The unique (user_id, movie_id) constraint is the final guard against concurrent duplicates.
     *
     * @return true when a new entry was created
     */
    @Transactional
    public boolean add(Long userId, Long movieId) {
        Movie movie = movies.require(movieId);
        if (watchlist.existsByUserIdAndMovieId(userId, movieId)) {
            return false;
        }
        watchlist.save(new WatchlistItem(users.getReferenceById(userId), movie));
        return true;
    }

    @Transactional
    public void remove(Long userId, Long movieId) {
        watchlist.findByUserIdAndMovieId(userId, movieId).ifPresent(watchlist::delete);
    }
}
