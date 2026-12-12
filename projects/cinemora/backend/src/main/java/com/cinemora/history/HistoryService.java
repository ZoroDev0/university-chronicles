package com.cinemora.history;

import com.cinemora.common.PageResponse;
import com.cinemora.movie.Movie;
import com.cinemora.movie.MovieRepository;
import com.cinemora.movie.MovieService;
import com.cinemora.user.UserRepository;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class HistoryService {

    /** Playback beyond this fraction of the runtime counts as finished. */
    static final double COMPLETION_THRESHOLD = 0.95;
    /** Ignore accidental clicks: only show titles watched for at least this long in Continue Watching. */
    static final int MIN_RESUME_SECONDS = 10;

    private final PlaybackProgressRepository progress;
    private final WatchHistoryRepository history;
    private final MovieService movieService;
    private final MovieRepository movieRepository;
    private final UserRepository users;

    public HistoryService(PlaybackProgressRepository progress, WatchHistoryRepository history,
                          MovieService movieService, MovieRepository movieRepository, UserRepository users) {
        this.progress = progress;
        this.history = history;
        this.movieService = movieService;
        this.movieRepository = movieRepository;
        this.users = users;
    }

    /** Called when an authorised playback session starts. Returns the resume position in seconds. */
    @Transactional
    public int startSession(Long userId, Movie movie) {
        int resume = progress.findByUserIdAndMovieId(userId, movie.getId())
                .filter(p -> !p.isCompleted())
                .map(PlaybackProgress::getPositionSeconds)
                .orElse(0);
        history.save(new WatchHistoryEntry(users.getReferenceById(userId), movie, resume));
        movieRepository.incrementViews(movie.getId());
        return resume;
    }

    @Transactional
    public HistoryDtos.ProgressDto record(Long userId, HistoryDtos.ProgressRequest request) {
        Movie movie = movieService.require(request.movieId());
        int duration = request.durationSeconds() == null ? 0 : request.durationSeconds();
        int position = request.positionSeconds();
        if (duration > 0 && position > duration) {
            position = duration;
        }
        boolean completed = Boolean.TRUE.equals(request.completed())
                || (duration > 0 && position >= duration * COMPLETION_THRESHOLD);

        PlaybackProgress row = progress.findByUserIdAndMovieId(userId, movie.getId())
                .orElseGet(() -> new PlaybackProgress(users.getReferenceById(userId), movie));
        row.update(completed ? 0 : position, duration, completed);
        progress.save(row);

        int finalPosition = position;
        history.findFirstByUserIdAndMovieIdOrderByStartedAtDescIdDesc(userId, movie.getId())
                .ifPresentOrElse(h -> h.update(finalPosition, completed),
                        () -> {
                            WatchHistoryEntry entry = new WatchHistoryEntry(users.getReferenceById(userId), movie, finalPosition);
                            entry.update(finalPosition, completed);
                            history.save(entry);
                        });
        return HistoryDtos.ProgressDto.from(row);
    }

    @Transactional(readOnly = true)
    public List<HistoryDtos.ContinueWatchingDto> continueWatching(Long userId) {
        return progress.findContinueWatching(userId, MIN_RESUME_SECONDS).stream()
                .limit(20)
                .map(HistoryDtos.ContinueWatchingDto::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<HistoryDtos.HistoryEntryDto> history(Long userId, int page, int size) {
        int safeSize = Math.max(1, Math.min(size, 100));
        return PageResponse.from(history.findForUser(userId, PageRequest.of(Math.max(page, 0), safeSize)),
                HistoryDtos.HistoryEntryDto::from);
    }

    @Transactional(readOnly = true)
    public List<Long> recentMovieIds(Long userId, int limit) {
        return history.findRecentMovieIds(userId, PageRequest.of(0, limit));
    }

    @Transactional
    public void removeFromContinueWatching(Long userId, Long movieId) {
        progress.deleteByUserIdAndMovieId(userId, movieId);
    }

    @Transactional
    public void clearHistory(Long userId) {
        history.deleteAllForUser(userId);
    }
}
