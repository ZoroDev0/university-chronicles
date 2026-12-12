package com.cinemora.streaming;

import com.cinemora.common.ForbiddenException;
import com.cinemora.common.NotFoundException;
import com.cinemora.config.CinemoraProperties;
import com.cinemora.history.HistoryService;
import com.cinemora.movie.Movie;
import com.cinemora.movie.MovieService;
import com.cinemora.profile.MaturityLevel;
import com.cinemora.profile.ProfileService;
import com.cinemora.series.Episode;
import com.cinemora.series.Series;
import com.cinemora.series.SeriesService;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Resolves authorised playback sources. Checks, in order: the caller is authenticated (security layer),
 * the title exists, the viewer's maturity setting permits its rating, and each source URL passes
 * {@link StreamUrlPolicy}. Only then are URLs returned.
 */
@Service
public class StreamingService {

    private static final Logger log = LoggerFactory.getLogger(StreamingService.class);

    static final String DEMO_NOTICE =
            "Demo stream: CINEMORA plays open-licensed Blender Foundation films (Big Buck Bunny, Sintel, "
                    + "Tears of Steel) in place of commercial titles.";

    private final MovieService movies;
    private final SeriesService series;
    private final HistoryService history;
    private final ProfileService profiles;
    private final StreamUrlPolicy policy;
    private final Duration sessionTtl;

    public StreamingService(MovieService movies, SeriesService series, HistoryService history,
                            ProfileService profiles, StreamUrlPolicy policy, CinemoraProperties props) {
        this.movies = movies;
        this.series = series;
        this.history = history;
        this.profiles = profiles;
        this.policy = policy;
        this.sessionTtl = Duration.ofMinutes(props.streaming() == null ? 240 : props.streaming().sessionTtlMinutes());
    }

    @Transactional
    public PlaybackInfo moviePlayback(Long userId, Long movieId) {
        Movie movie = movies.require(movieId);
        checkMaturity(userId, movie.getContentRating(), movie.getTitle());

        Set<String> seen = new LinkedHashSet<>();
        List<PlaybackInfo.Source> sources = new ArrayList<>();
        addSource(sources, seen, movie.getVideoUrl(), "Primary");
        movie.getVideoAssets().stream()
                .filter(a -> a.getAssetType() == VideoAsset.AssetType.FEATURE)
                .forEach(a -> addSource(sources, seen, a.getUrl(), a.getLabel()));
        requireSources(sources, movie.getTitle());

        int resume = history.startSession(userId, movie);
        log.debug("Playback session user={} movie={} resume={}s", userId, movieId, resume);
        return new PlaybackInfo(UUID.randomUUID().toString(), "MOVIE", movie.getId(), movie.getId(),
                movie.getTitle(), movie.getReleaseYear() + " · " + movie.getContentRating(),
                movie.getPosterUrl(), movie.getBackdropUrl(), sources, resume, movie.getDurationMinutes() * 60,
                true, isDemo(sources), isDemo(sources) ? DEMO_NOTICE : null, Instant.now().plus(sessionTtl));
    }

    @Transactional(readOnly = true)
    public PlaybackInfo trailerPlayback(Long userId, Long movieId) {
        Movie movie = movies.require(movieId);
        List<PlaybackInfo.Source> sources = new ArrayList<>();
        Set<String> seen = new LinkedHashSet<>();
        addSource(sources, seen, movie.getTrailerUrl(), "Trailer");
        movie.getVideoAssets().stream()
                .filter(a -> a.getAssetType() == VideoAsset.AssetType.TRAILER)
                .forEach(a -> addSource(sources, seen, a.getUrl(), a.getLabel()));
        if (sources.isEmpty()) {
            throw new NotFoundException("No trailer is available for " + movie.getTitle());
        }
        return new PlaybackInfo(UUID.randomUUID().toString(), "TRAILER", movie.getId(), movie.getId(),
                movie.getTitle() + " — Trailer", "Trailer", movie.getPosterUrl(), movie.getBackdropUrl(), sources,
                0, 0, false, isDemo(sources), isDemo(sources) ? DEMO_NOTICE : null, Instant.now().plus(sessionTtl));
    }

    @Transactional(readOnly = true)
    public PlaybackInfo episodePlayback(Long userId, Long episodeId) {
        Episode episode = series.requireEpisode(episodeId);
        Series show = episode.getSeason().getSeries();
        checkMaturity(userId, show.getContentRating(), show.getTitle());
        List<PlaybackInfo.Source> sources = new ArrayList<>();
        addSource(sources, new LinkedHashSet<>(), episode.getVideoUrl(), "Episode");
        requireSources(sources, episode.getTitle());
        String subtitle = "S" + episode.getSeason().getSeasonNumber() + ":E" + episode.getEpisodeNumber()
                + " · " + episode.getTitle();
        return new PlaybackInfo(UUID.randomUUID().toString(), "EPISODE", episode.getId(), null, show.getTitle(),
                subtitle, show.getPosterUrl(), show.getBackdropUrl(), sources, 0, episode.getDurationMinutes() * 60,
                false, isDemo(sources), isDemo(sources) ? DEMO_NOTICE : null, Instant.now().plus(sessionTtl));
    }

    private void checkMaturity(Long userId, String contentRating, String title) {
        MaturityLevel level = profiles.maturityOf(userId);
        if (!level.allows(contentRating)) {
            throw new ForbiddenException("'" + title + "' is rated " + contentRating
                    + " and is not available on a " + level.name() + " profile");
        }
    }

    private void addSource(List<PlaybackInfo.Source> out, Set<String> seen, String url, String label) {
        if (url == null || url.isBlank() || !seen.add(url)) {
            return;
        }
        if (!policy.isAllowed(url)) {
            log.warn("Rejected playback URL on a non-allow-listed host: {}", url);
            return;
        }
        out.add(new PlaybackInfo.Source(url, VideoAsset.detectFormat(url), label));
    }

    private static void requireSources(List<PlaybackInfo.Source> sources, String title) {
        if (sources.isEmpty()) {
            throw new NotFoundException("No authorised playback source is available for " + title);
        }
    }

    private static boolean isDemo(List<PlaybackInfo.Source> sources) {
        return sources.stream().noneMatch(s -> s.url().startsWith("/"));
    }
}
