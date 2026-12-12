package com.cinemora.admin;

import com.cinemora.common.BadRequestException;
import com.cinemora.common.NotFoundException;
import com.cinemora.common.PageResponse;
import com.cinemora.genre.Genre;
import com.cinemora.genre.GenreRepository;
import com.cinemora.movie.Movie;
import com.cinemora.movie.MovieChangedEvent;
import com.cinemora.movie.MovieRepository;
import com.cinemora.movie.MovieRequest;
import com.cinemora.streaming.VideoAsset;
import com.cinemora.streaming.VideoAssetRepository;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MovieAdminService {

    private static final Logger log = LoggerFactory.getLogger(MovieAdminService.class);

    private final MovieRepository movies;
    private final GenreRepository genres;
    private final VideoAssetRepository assets;
    private final ApplicationEventPublisher events;

    public MovieAdminService(MovieRepository movies, GenreRepository genres, VideoAssetRepository assets,
                             ApplicationEventPublisher events) {
        this.movies = movies;
        this.genres = genres;
        this.assets = assets;
        this.events = events;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminDtos.AdminMovieDto> list(String q, int page, int size) {
        Specification<Movie> spec = (q == null || q.isBlank()) ? null : (root, query, cb) ->
                cb.like(cb.lower(root.get("title")), "%" + q.trim().toLowerCase(Locale.ROOT) + "%");
        var pageable = PageRequest.of(Math.max(page, 0), Math.max(1, Math.min(size, 100)),
                Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id")));
        return PageResponse.from(movies.findAll(spec, pageable), AdminDtos.AdminMovieDto::from);
    }

    @Transactional(readOnly = true)
    public AdminDtos.AdminMovieDto get(Long id) {
        return AdminDtos.AdminMovieDto.from(require(id));
    }

    @Transactional
    public AdminDtos.AdminMovieDto create(MovieRequest request) {
        Movie movie = new Movie();
        apply(movie, request);
        movie = movies.save(movie);
        events.publishEvent(new MovieChangedEvent(movie.getId(), false));
        log.info("Admin created movie id={} title='{}'", movie.getId(), movie.getTitle());
        return AdminDtos.AdminMovieDto.from(movie);
    }

    @Transactional
    public AdminDtos.AdminMovieDto update(Long id, MovieRequest request) {
        Movie movie = require(id);
        apply(movie, request);
        movies.saveAndFlush(movie);
        events.publishEvent(new MovieChangedEvent(movie.getId(), false));
        log.info("Admin updated movie id={}", id);
        return AdminDtos.AdminMovieDto.from(movie);
    }

    @Transactional
    public void delete(Long id) {
        Movie movie = require(id);
        movies.delete(movie);
        events.publishEvent(new MovieChangedEvent(id, true));
        log.info("Admin deleted movie id={} title='{}'", id, movie.getTitle());
    }

    @Transactional
    public AdminDtos.AdminMovieDto setFeatured(Long id, boolean featured) {
        Movie movie = require(id);
        movie.setFeatured(featured);
        return AdminDtos.AdminMovieDto.from(movie);
    }

    @Transactional
    public AdminDtos.VideoAssetDto addAsset(Long movieId, AdminDtos.VideoAssetRequest request) {
        Movie movie = require(movieId);
        VideoAsset asset = new VideoAsset(movie, request.assetType(), VideoAsset.detectFormat(request.url()),
                request.url().trim(), blankToNull(request.quality()), blankToNull(request.label()),
                request.sortOrder() == null ? movie.getVideoAssets().size() + 1 : request.sortOrder());
        movie.getVideoAssets().add(asset);
        return AdminDtos.VideoAssetDto.from(assets.save(asset));
    }

    @Transactional
    public void removeAsset(Long movieId, Long assetId) {
        Movie movie = require(movieId);
        boolean removed = movie.getVideoAssets().removeIf(a -> a.getId().equals(assetId));
        if (!removed) {
            throw NotFoundException.of("Video asset", assetId);
        }
    }

    private Movie require(Long id) {
        return movies.findById(id).orElseThrow(() -> NotFoundException.of("Movie", id));
    }

    private void apply(Movie m, MovieRequest r) {
        m.setTitle(r.title().trim());
        m.setDescription(r.description().trim());
        m.setReleaseYear(r.releaseYear());
        m.setDurationMinutes(r.durationMinutes());
        m.setRating(r.rating());
        m.setPosterUrl(blankToNull(r.posterUrl()));
        m.setBackdropUrl(blankToNull(r.backdropUrl()));
        m.setTrailerUrl(blankToNull(r.trailerUrl()));
        m.setVideoUrl(blankToNull(r.videoUrl()));
        m.setLanguage(r.language().trim());
        m.setContentRating(r.contentRating().trim().toUpperCase(Locale.ROOT));
        m.setDirector(blankToNull(r.director()));
        m.setCastMembers(blankToNull(r.castMembers()));
        m.setThemes(blankToNull(r.themes()));
        m.setMood(blankToNull(r.mood()));
        m.setFeatured(r.featured());
        m.setTrending(r.trending());
        m.setPopularity(r.popularity() == null ? 50 : r.popularity());
        Set<Long> ids = r.genreIds() == null ? Set.of() : r.genreIds();
        List<Genre> found = genres.findAllById(ids);
        if (found.size() != ids.size()) {
            Set<Long> missing = new HashSet<>(ids);
            found.forEach(g -> missing.remove(g.getId()));
            throw new BadRequestException("Unknown genre id(s): " + missing);
        }
        m.setGenres(new LinkedHashSet<>(found));
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
