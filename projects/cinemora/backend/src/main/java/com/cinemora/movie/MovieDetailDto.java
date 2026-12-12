package com.cinemora.movie;

import com.cinemora.genre.GenreDto;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/** Full public detail. Deliberately omits the playback URL; clients must use the streaming endpoint. */
public record MovieDetailDto(
        Long id,
        String title,
        String description,
        int releaseYear,
        int durationMinutes,
        BigDecimal rating,
        String posterUrl,
        String backdropUrl,
        String trailerUrl,
        String language,
        String contentRating,
        String director,
        List<String> cast,
        List<String> themes,
        List<String> mood,
        boolean featured,
        boolean trending,
        boolean playable,
        List<GenreDto> genres,
        Instant createdAt) {

    public static MovieDetailDto from(Movie m) {
        return new MovieDetailDto(m.getId(), m.getTitle(), m.getDescription(), m.getReleaseYear(),
                m.getDurationMinutes(), m.getRating(), m.getPosterUrl(), m.getBackdropUrl(), m.getTrailerUrl(),
                m.getLanguage(), m.getContentRating(), m.getDirector(), split(m.getCastMembers()),
                split(m.getThemes()), split(m.getMood()), m.isFeatured(), m.isTrending(),
                m.getVideoUrl() != null || !m.getVideoAssets().isEmpty(),
                m.getGenres().stream().map(GenreDto::from).toList(), m.getCreatedAt());
    }

    static List<String> split(String csv) {
        if (csv == null || csv.isBlank()) return List.of();
        return java.util.Arrays.stream(csv.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
    }
}
