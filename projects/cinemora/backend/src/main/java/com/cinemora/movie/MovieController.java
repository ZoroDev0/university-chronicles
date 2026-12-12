package com.cinemora.movie;

import com.cinemora.common.PageResponse;
import com.cinemora.recommendation.RecommendationService;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/movies")
public class MovieController {

    private final MovieService movieService;
    private final RecommendationService recommendations;

    public MovieController(MovieService movieService, RecommendationService recommendations) {
        this.movieService = movieService;
        this.recommendations = recommendations;
    }

    @GetMapping
    public PageResponse<MovieSummaryDto> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long genreId,
            @RequestParam(required = false) String genre,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) Integer maxDuration,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String sort) {
        return movieService.list(new MovieQuery(q, genreId, genre, year, maxDuration), page, size, sort);
    }

    @GetMapping("/featured")
    public List<MovieSummaryDto> featured() {
        return movieService.featured();
    }

    @GetMapping("/trending")
    public List<MovieSummaryDto> trending(@RequestParam(defaultValue = "20") int limit) {
        return movieService.trending(limit);
    }

    @GetMapping("/popular")
    public List<MovieSummaryDto> popular(@RequestParam(defaultValue = "20") int limit) {
        return movieService.popular(limit);
    }

    @GetMapping("/recent")
    public List<MovieSummaryDto> recent(@RequestParam(defaultValue = "20") int limit) {
        return movieService.recent(limit);
    }

    @GetMapping("/search")
    public PageResponse<MovieSummaryDto> search(
            @RequestParam String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String sort) {
        return movieService.search(q, page, size, sort);
    }

    @GetMapping("/genre/{genreId}")
    public PageResponse<MovieSummaryDto> byGenre(
            @PathVariable Long genreId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String sort) {
        return movieService.byGenre(genreId, page, size, sort);
    }

    @GetMapping("/{id}")
    public MovieDetailDto get(@PathVariable Long id) {
        return movieService.get(id);
    }

    @GetMapping("/{id}/similar")
    public List<MovieSummaryDto> similar(@PathVariable Long id, @RequestParam(defaultValue = "12") int limit) {
        return recommendations.similarTo(id, Math.max(1, Math.min(limit, 30)));
    }
}
