package com.cinemora.recommendation;

import com.cinemora.ai.embedding.EmbeddingService;
import com.cinemora.ai.embedding.VectorMath;
import com.cinemora.ai.vector.VectorStore;
import com.cinemora.genre.Genre;
import com.cinemora.history.HistoryService;
import com.cinemora.movie.Movie;
import com.cinemora.movie.MovieRepository;
import com.cinemora.movie.MovieService;
import com.cinemora.movie.MovieSummaryDto;
import com.cinemora.watchlist.WatchlistService;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Content-based recommendations: combines embedding similarity (movie centroids in the RAG vector store) with
 * genre overlap. Personal picks are seeded from the viewer's recent history and My List.
 */
@Service
@Transactional(readOnly = true)
public class RecommendationService {

    public record PersonalPicks(List<String> basedOn, List<MovieSummaryDto> movies) {}

    private static final double EMBEDDING_WEIGHT = 0.7;
    private static final double GENRE_WEIGHT = 0.3;

    private final MovieRepository movies;
    private final MovieService movieService;
    private final VectorStore vectorStore;
    private final EmbeddingService embeddings;
    private final HistoryService history;
    private final WatchlistService watchlist;

    public RecommendationService(MovieRepository movies, MovieService movieService, VectorStore vectorStore,
                                 EmbeddingService embeddings, HistoryService history, WatchlistService watchlist) {
        this.movies = movies;
        this.movieService = movieService;
        this.vectorStore = vectorStore;
        this.embeddings = embeddings;
        this.history = history;
        this.watchlist = watchlist;
    }

    public List<MovieSummaryDto> similarTo(Long movieId, int limit) {
        Movie seed = movieService.require(movieId);
        return rank(List.of(seed), Set.of(movieId), limit);
    }

    public PersonalPicks forUser(Long userId, int limit) {
        LinkedHashSet<Long> seedIds = new LinkedHashSet<>(history.recentMovieIds(userId, 5));
        watchlist.movieIds(userId).stream().limit(5).forEach(seedIds::add);
        if (seedIds.isEmpty()) {
            return new PersonalPicks(List.of(), movieService.popular(limit));
        }
        List<Movie> seeds = movies.findByIdIn(seedIds);
        List<MovieSummaryDto> picks = rank(seeds, seedIds, limit);
        return new PersonalPicks(seeds.stream().map(Movie::getTitle).limit(3).toList(), picks);
    }

    private List<MovieSummaryDto> rank(List<Movie> seeds, Set<Long> exclude, int limit) {
        String model = embeddings.modelId();
        List<float[]> centroids = new ArrayList<>();
        for (Movie s : seeds) {
            vectorStore.movieCentroid(s.getId(), model).ifPresent(centroids::add);
        }
        Set<Long> seedGenres = seeds.stream().flatMap(m -> m.getGenres().stream()).map(Genre::getId)
                .collect(Collectors.toSet());

        Map<Long, Double> embeddingScore = new HashMap<>();
        if (!centroids.isEmpty()) {
            float[] query = VectorMath.blend(centroids, centroids.stream().map(c -> 1.0).toList());
            for (VectorStore.Match match : vectorStore.search(query, model, 200, id -> !exclude.contains(id))) {
                embeddingScore.merge(match.movieId(), match.score(), Math::max);
            }
        }

        List<Movie> candidates = seedGenres.isEmpty() && embeddingScore.isEmpty()
                ? movies.findPopular(PageRequest.of(0, limit + exclude.size()))
                : new ArrayList<>(unionCandidates(seedGenres, embeddingScore.keySet(), exclude));

        return candidates.stream()
                .filter(m -> !exclude.contains(m.getId()))
                .map(m -> Map.entry(m, score(m, seedGenres, embeddingScore)))
                .sorted(Map.Entry.<Movie, Double>comparingByValue(Comparator.reverseOrder())
                        .thenComparing(e -> e.getKey().getRating(), Comparator.reverseOrder()))
                .limit(limit)
                .map(e -> MovieSummaryDto.from(e.getKey()))
                .toList();
    }

    private List<Movie> unionCandidates(Set<Long> genres, Set<Long> embeddedIds, Set<Long> exclude) {
        Set<Long> excludeSafe = exclude.isEmpty() ? Set.of(-1L) : exclude;
        Map<Long, Movie> out = new HashMap<>();
        if (!genres.isEmpty()) {
            movies.findByAnyGenre(genres, excludeSafe).forEach(m -> out.put(m.getId(), m));
        }
        Set<Long> missing = new HashSet<>(embeddedIds);
        missing.removeAll(out.keySet());
        if (!missing.isEmpty()) {
            movies.findByIdIn(missing).forEach(m -> out.put(m.getId(), m));
        }
        return new ArrayList<>(out.values());
    }

    private static double score(Movie m, Set<Long> seedGenres, Map<Long, Double> embeddingScore) {
        Set<Long> g = m.getGenres().stream().map(Genre::getId).collect(Collectors.toSet());
        double jaccard = 0;
        if (!g.isEmpty() && !seedGenres.isEmpty()) {
            Set<Long> inter = new HashSet<>(g);
            inter.retainAll(seedGenres);
            Set<Long> union = new HashSet<>(g);
            union.addAll(seedGenres);
            jaccard = (double) inter.size() / union.size();
        }
        double emb = Optional.ofNullable(embeddingScore.get(m.getId())).orElse(0.0);
        return embeddingScore.isEmpty() ? jaccard : EMBEDDING_WEIGHT * emb + GENRE_WEIGHT * jaccard;
    }
}
