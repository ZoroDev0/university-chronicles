package com.cinemora.watchlist;

import com.cinemora.movie.MovieSummaryDto;
import java.time.Instant;

public record WatchlistEntryDto(MovieSummaryDto movie, Instant addedAt) {

    static WatchlistEntryDto from(WatchlistItem item) {
        return new WatchlistEntryDto(MovieSummaryDto.from(item.getMovie()), item.getCreatedAt());
    }
}
