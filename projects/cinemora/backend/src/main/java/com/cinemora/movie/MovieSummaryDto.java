package com.cinemora.movie;

import com.cinemora.genre.Genre;
import java.math.BigDecimal;
import java.util.List;

/** Card-level view of a movie used in rows, search results and AI references. */
public record MovieSummaryDto(
        Long id,
        String title,
        String description,
        int releaseYear,
        int durationMinutes,
        BigDecimal rating,
        String posterUrl,
        String backdropUrl,
        String contentRating,
        String language,
        boolean featured,
        boolean trending,
        List<String> genres) {

    public static MovieSummaryDto from(Movie m) {
        return new MovieSummaryDto(m.getId(), m.getTitle(), m.getDescription(), m.getReleaseYear(),
                m.getDurationMinutes(), m.getRating(), m.getPosterUrl(), m.getBackdropUrl(), m.getContentRating(),
                m.getLanguage(), m.isFeatured(), m.isTrending(),
                m.getGenres().stream().map(Genre::getName).toList());
    }
}
