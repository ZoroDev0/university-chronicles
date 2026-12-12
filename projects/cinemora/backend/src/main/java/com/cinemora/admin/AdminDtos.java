package com.cinemora.admin;

import com.cinemora.genre.GenreDto;
import com.cinemora.movie.Movie;
import com.cinemora.movie.MovieSummaryDto;
import com.cinemora.streaming.VideoAsset;
import com.cinemora.user.Role;
import com.cinemora.user.User;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class AdminDtos {

    private AdminDtos() {}

    public record VideoAssetDto(Long id, VideoAsset.AssetType assetType, VideoAsset.Format format, String url,
                                String quality, String label, int sortOrder) {

        static VideoAssetDto from(VideoAsset a) {
            return new VideoAssetDto(a.getId(), a.getAssetType(), a.getFormat(), a.getUrl(), a.getQuality(),
                    a.getLabel(), a.getSortOrder());
        }
    }

    public record VideoAssetRequest(
            @NotNull VideoAsset.AssetType assetType,
            @NotBlank @Size(max = 500)
            @Pattern(regexp = "^(https?://[^\\s]+|/uploads/[A-Za-z0-9._-]+)$", message = "must be an http(s) URL or /uploads path")
            String url,
            @Size(max = 20) String quality,
            @Size(max = 120) String label,
            @Min(0) Integer sortOrder) {}

    /** Admin view: includes playback URL, assets and statistics hidden from the public API. */
    public record AdminMovieDto(Long id, String title, String description, int releaseYear, int durationMinutes,
                                BigDecimal rating, String posterUrl, String backdropUrl, String trailerUrl,
                                String videoUrl, String language, String contentRating, String director,
                                String castMembers, String themes, String mood, boolean featured, boolean trending,
                                int popularity, long viewCount, List<GenreDto> genres, List<VideoAssetDto> videoAssets,
                                Instant createdAt, Instant updatedAt) {

        static AdminMovieDto from(Movie m) {
            return new AdminMovieDto(m.getId(), m.getTitle(), m.getDescription(), m.getReleaseYear(),
                    m.getDurationMinutes(), m.getRating(), m.getPosterUrl(), m.getBackdropUrl(), m.getTrailerUrl(),
                    m.getVideoUrl(), m.getLanguage(), m.getContentRating(), m.getDirector(), m.getCastMembers(),
                    m.getThemes(), m.getMood(), m.isFeatured(), m.isTrending(), m.getPopularity(), m.getViewCount(),
                    m.getGenres().stream().map(GenreDto::from).toList(),
                    m.getVideoAssets().stream().map(VideoAssetDto::from).toList(), m.getCreatedAt(), m.getUpdatedAt());
        }
    }

    public record AdminUserDto(Long id, String email, Role role, boolean enabled, String displayName, Instant createdAt) {

        static AdminUserDto from(User u, String displayName) {
            return new AdminUserDto(u.getId(), u.getEmail(), u.getRole(), u.isEnabled(), displayName, u.getCreatedAt());
        }
    }

    public record RoleRequest(@NotNull Role role) {}

    public record FeaturedRequest(boolean featured) {}

    public record PopularMovie(MovieSummaryDto movie, long views, long watchlistCount) {}

    public record GenreStat(String name, long movieCount) {}

    public record Dashboard(long totalUsers, long totalAdmins, long totalMovies, long totalSeries, long totalGenres,
                            long totalWatchlistEntries, long totalPlaybackSessions, long featuredMovies,
                            List<PopularMovie> popularMovies, List<AdminUserDto> recentUsers,
                            List<GenreStat> genreDistribution, String aiMode, long indexedChunks) {}

    public record UploadResponse(String url, String contentType, long size) {}
}
