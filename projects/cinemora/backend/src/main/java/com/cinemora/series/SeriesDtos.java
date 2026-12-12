package com.cinemora.series;

import com.cinemora.genre.Genre;
import java.math.BigDecimal;
import java.util.List;

/** Public series DTOs. Episode playback URLs are only handed out by the streaming endpoint. */
public final class SeriesDtos {

    private SeriesDtos() {}

    public record SeriesSummary(Long id, String title, String description, int startYear, Integer endYear,
                                BigDecimal rating, String posterUrl, String backdropUrl, String contentRating,
                                String language, boolean featured, int seasonCount, List<String> genres) {

        public static SeriesSummary from(Series s) {
            return new SeriesSummary(s.getId(), s.getTitle(), s.getDescription(), s.getStartYear(), s.getEndYear(),
                    s.getRating(), s.getPosterUrl(), s.getBackdropUrl(), s.getContentRating(), s.getLanguage(),
                    s.isFeatured(), s.getSeasons().size(), s.getGenres().stream().map(Genre::getName).toList());
        }
    }

    public record EpisodeDto(Long id, int episodeNumber, String title, String description, int durationMinutes,
                             boolean playable) {

        public static EpisodeDto from(Episode e) {
            return new EpisodeDto(e.getId(), e.getEpisodeNumber(), e.getTitle(), e.getDescription(),
                    e.getDurationMinutes(), e.getVideoUrl() != null);
        }
    }

    public record SeasonDto(Long id, int seasonNumber, String title, Integer releaseYear, List<EpisodeDto> episodes) {

        public static SeasonDto from(Season s) {
            return new SeasonDto(s.getId(), s.getSeasonNumber(), s.getTitle(), s.getReleaseYear(),
                    s.getEpisodes().stream().map(EpisodeDto::from).toList());
        }
    }

    public record SeriesDetail(SeriesSummary series, String trailerUrl, List<SeasonDto> seasons) {

        public static SeriesDetail from(Series s) {
            return new SeriesDetail(SeriesSummary.from(s), s.getTrailerUrl(),
                    s.getSeasons().stream().map(SeasonDto::from).toList());
        }
    }
}
