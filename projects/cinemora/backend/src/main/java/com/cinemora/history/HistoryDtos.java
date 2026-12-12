package com.cinemora.history;

import com.cinemora.movie.MovieSummaryDto;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;

public final class HistoryDtos {

    private HistoryDtos() {}

    public record ProgressRequest(
            @NotNull Long movieId,
            @NotNull @Min(0) @Max(86_400) Integer positionSeconds,
            @Min(0) @Max(86_400) Integer durationSeconds,
            Boolean completed) {}

    public record ProgressDto(Long movieId, int positionSeconds, int durationSeconds, boolean completed,
                              int percent, Instant updatedAt) {

        static ProgressDto from(PlaybackProgress p) {
            return new ProgressDto(p.getMovie().getId(), p.getPositionSeconds(), p.getDurationSeconds(),
                    p.isCompleted(), percentOf(p.getPositionSeconds(), p.getDurationSeconds()), p.getUpdatedAt());
        }
    }

    public record ContinueWatchingDto(MovieSummaryDto movie, int positionSeconds, int durationSeconds,
                                      int percent, Instant updatedAt) {

        static ContinueWatchingDto from(PlaybackProgress p) {
            return new ContinueWatchingDto(MovieSummaryDto.from(p.getMovie()), p.getPositionSeconds(),
                    p.getDurationSeconds(), percentOf(p.getPositionSeconds(), p.getDurationSeconds()), p.getUpdatedAt());
        }
    }

    public record HistoryEntryDto(Long id, MovieSummaryDto movie, Instant watchedAt, int lastPositionSeconds,
                                  boolean completed) {

        static HistoryEntryDto from(WatchHistoryEntry h) {
            return new HistoryEntryDto(h.getId(), MovieSummaryDto.from(h.getMovie()), h.getStartedAt(),
                    h.getLastPosition(), h.isCompleted());
        }
    }

    static int percentOf(int position, int duration) {
        if (duration <= 0) return 0;
        return (int) Math.min(100, Math.round(position * 100.0 / duration));
    }
}
