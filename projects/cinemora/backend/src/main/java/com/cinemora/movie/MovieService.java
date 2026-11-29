package com.cinemora.movie;

import com.cinemora.common.BadRequestException;
import com.cinemora.common.NotFoundException;
import com.cinemora.common.PageResponse;
import com.cinemora.genre.GenreRepository;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Read-side catalogue operations. Admin mutations live in {@code admin.MovieAdminService}. */
@Service
@Transactional(readOnly = true)
public class MovieService {

    public static final int MAX_PAGE_SIZE = 100;

    private static final Map<String, String> SORTABLE = Map.of(
            "title", "title",
            "year", "releaseYear",
            "releaseyear", "releaseYear",
            "rating", "rating",
            "created", "createdAt",
            "createdat", "createdAt",
            "popularity", "popularity",
            "duration", "durationMinutes");

    private final MovieRepository movies;
    private final GenreRepository genres;

    public MovieService(MovieRepository movies, GenreRepository genres) {
        this.movies = movies;
        this.genres = genres;
    }

    public PageResponse<MovieSummaryDto> list(MovieQuery query, int page, int size, String sort) {
        Specification<Movie> spec = Specification.allOf(
                MovieSpecifications.matchesText(query.q()),
                MovieSpecifications.inGenre(query.genreId(), query.genre()),
                MovieSpecifications.releasedIn(query.year()),
                MovieSpecifications.maxDuration(query.maxDuration()));
        Page<Movie> result = movies.findAll(spec, pageable(page, size, sort));
        return PageResponse.from(result, MovieSummaryDto::from);
    }

    public PageResponse<MovieSummaryDto> search(String q, int page, int size, String sort) {
        if (q == null || q.isBlank()) {
            throw new BadRequestException("Query parameter 'q' must not be blank");
        }
        return list(new MovieQuery(q, null, null, null, null), page, size, sort);
    }

    public PageResponse<MovieSummaryDto> byGenre(Long genreId, int page, int size, String sort) {
        if (!genres.existsById(genreId)) {
            throw NotFoundException.of("Genre", genreId);
        }
        return list(new MovieQuery(null, genreId, null, null, null), page, size, sort);
    }

    public MovieDetailDto get(Long id) {
        return MovieDetailDto.from(require(id));
    }

    public Movie require(Long id) {
        return movies.findById(id).orElseThrow(() -> NotFoundException.of("Movie", id));
    }

    public List<MovieSummaryDto> featured() {
        return movies.findByFeaturedTrueOrderByPopularityDesc().stream().map(MovieSummaryDto::from).toList();
    }

    public List<MovieSummaryDto> trending(int limit) {
        return movies.findByTrendingTrueOrderByPopularityDesc(PageRequest.of(0, clamp(limit)))
                .stream().map(MovieSummaryDto::from).toList();
    }

    public List<MovieSummaryDto> popular(int limit) {
        return movies.findPopular(PageRequest.of(0, clamp(limit))).stream().map(MovieSummaryDto::from).toList();
    }

    public List<MovieSummaryDto> recent(int limit) {
        return movies.findAllByOrderByCreatedAtDesc(PageRequest.of(0, clamp(limit)))
                .stream().map(MovieSummaryDto::from).toList();
    }

    static Pageable pageable(int page, int size, String sort) {
        if (page < 0) throw new BadRequestException("page must be >= 0");
        if (size < 1 || size > MAX_PAGE_SIZE) throw new BadRequestException("size must be between 1 and " + MAX_PAGE_SIZE);
        return PageRequest.of(page, size, parseSort(sort));
    }

    static Sort parseSort(String sort) {
        if (sort == null || sort.isBlank()) {
            return Sort.by(Sort.Order.desc("popularity"), Sort.Order.asc("id"));
        }
        String[] parts = sort.split(",");
        String field = SORTABLE.get(parts[0].trim().toLowerCase(Locale.ROOT));
        if (field == null) {
            throw new BadRequestException("Unsupported sort field '" + parts[0] + "'. Use one of: " + SORTABLE.keySet());
        }
        boolean desc = parts.length > 1 && parts[1].trim().equalsIgnoreCase("desc");
        return Sort.by(desc ? Sort.Order.desc(field) : Sort.Order.asc(field), Sort.Order.asc("id"));
    }

    private static int clamp(int limit) {
        return Math.max(1, Math.min(limit, 50));
    }
}
