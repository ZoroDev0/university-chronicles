package com.cinemora.ai.rag;

import com.cinemora.ai.embedding.EmbeddingService;
import com.cinemora.ai.embedding.TextNormalizer;
import com.cinemora.ai.embedding.VectorMath;
import com.cinemora.ai.vector.VectorStore;
import com.cinemora.genre.Genre;
import com.cinemora.genre.GenreRepository;
import com.cinemora.movie.Movie;
import com.cinemora.movie.MovieRepository;
import com.cinemora.profile.MaturityLevel;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Semantic-retrieval step: embeds the request, searches the vector store under hard constraints, aggregates chunk
 * hits per movie and returns only movies that exist in the catalogue.
 */
@Service
public class RetrievalService {

    public record RetrievedMovie(Movie movie, double score, String matchedPassage) {}

    public record RetrievalResult(String query, QueryConstraints constraints, String embeddingModel,
                                  boolean semanticModel, List<RetrievedMovie> movies) {

        public boolean isEmpty() {
            return movies.isEmpty();
        }
    }

    private static final double GENRE_BOOST = 0.06;
    private static final double QUALITY_WEIGHT = 0.015;

    private final EmbeddingService embeddings;
    private final VectorStore vectorStore;
    private final MovieRepository movies;
    private final GenreRepository genres;
    private final QueryAnalyzer analyzer;

    public RetrievalService(EmbeddingService embeddings, VectorStore vectorStore, MovieRepository movies,
                            GenreRepository genres, QueryAnalyzer analyzer) {
        this.embeddings = embeddings;
        this.vectorStore = vectorStore;
        this.movies = movies;
        this.genres = genres;
        this.analyzer = analyzer;
    }

    @Transactional(readOnly = true)
    public RetrievalResult retrieve(String query, int topK, MaturityLevel maturity) {
        List<Movie> catalogue = movies.findAll();
        List<Genre> allGenres = genres.findAll();
        List<QueryAnalyzer.TitleRef> titles = catalogue.stream()
                .map(m -> new QueryAnalyzer.TitleRef(m.getId(), m.getTitle())).toList();
        QueryConstraints c = analyzer.analyze(query, titles, allGenres);
        String model = embeddings.modelId();

        Map<Long, Movie> byId = catalogue.stream().collect(Collectors.toMap(Movie::getId, Function.identity()));
        Set<Long> allowed = new HashSet<>();
        for (Movie m : catalogue) {
            if (passes(m, c, maturity)) allowed.add(m.getId());
        }

        // Query vector: the request text, blended with the reference movie's centroid for "similar to X".
        List<float[]> parts = new ArrayList<>();
        List<Double> weights = new ArrayList<>();
        List<String> queryTokens = TextNormalizer.tokens(c.semanticQuery());
        if (!queryTokens.isEmpty() || embeddings.isSemantic()) {
            parts.add(embeddings.embed(c.semanticQuery().isBlank() ? query : c.semanticQuery()));
            weights.add(1.0);
        }
        Optional<float[]> centroid = c.referenceMovieId() == null
                ? Optional.empty() : vectorStore.movieCentroid(c.referenceMovieId(), model);
        centroid.ifPresent(v -> {
            parts.add(v);
            weights.add(parts.size() > 1 ? 1.5 : 1.0);
        });
        if (c.referenceMovieId() != null) {
            allowed.remove(c.referenceMovieId());
        }
        if (parts.isEmpty()) {
            // Pure constraint request (e.g. "something under 90 minutes"): rank everything that satisfies it.
            if (!c.describe().isEmpty() || !c.genreIds().isEmpty()) {
                List<RetrievedMovie> byQuality = catalogue.stream()
                        .filter(m -> allowed.contains(m.getId()))
                        .filter(m -> c.genreIds().isEmpty()
                                || m.getGenres().stream().anyMatch(g -> c.genreIds().contains(g.getId())))
                        .sorted(Comparator.comparing(Movie::getRating).reversed())
                        .limit(topK)
                        .map(m -> new RetrievedMovie(m, 0.0, null))
                        .toList();
                byQuality.forEach(r -> r.movie().getGenres().size());
                return new RetrievalResult(query, c, model, embeddings.isSemantic(), byQuality);
            }
            return new RetrievalResult(query, c, model, embeddings.isSemantic(), List.of());
        }
        float[] qv = VectorMath.blend(parts, weights);

        List<VectorStore.Match> matches = vectorStore.search(qv, model, Math.max(topK * 6, 30), allowed::contains);
        boolean lexicalCheck = !embeddings.isSemantic() && centroid.isEmpty();
        Set<String> qTokenSet = new HashSet<>(queryTokens);

        // Aggregate per movie: best chunk score plus a small bonus for additional matching chunks.
        Map<Long, double[]> scores = new LinkedHashMap<>();
        Map<Long, String> passages = new LinkedHashMap<>();
        for (VectorStore.Match match : matches) {
            if (match.score() < embeddings.minRelevance()) continue;
            if (lexicalCheck && !sharesToken(match.content(), qTokenSet)) continue;
            double[] agg = scores.computeIfAbsent(match.movieId(), k -> new double[]{0, 0});
            if (match.score() > agg[0]) {
                agg[1] = Math.max(agg[1], agg[0]);
                agg[0] = match.score();
                passages.put(match.movieId(), match.content());
            } else {
                agg[1] = Math.max(agg[1], match.score());
            }
        }

        Set<Long> wantedGenres = new HashSet<>(c.genreIds());
        List<RetrievedMovie> ranked = new ArrayList<>();
        for (Map.Entry<Long, double[]> e : scores.entrySet()) {
            Movie m = byId.get(e.getKey());
            if (m == null) continue; // stale vector for a deleted movie: never surface it
            double score = e.getValue()[0] + 0.25 * e.getValue()[1];
            if (!wantedGenres.isEmpty() && m.getGenres().stream().anyMatch(g -> wantedGenres.contains(g.getId()))) {
                score += GENRE_BOOST;
            }
            score += QUALITY_WEIGHT * m.getRating().doubleValue() / 10.0;
            ranked.add(new RetrievedMovie(m, score, passages.get(e.getKey())));
        }
        ranked.sort(Comparator.comparingDouble(RetrievedMovie::score).reversed());
        List<RetrievedMovie> top = ranked.stream().limit(topK).toList();
        top.forEach(r -> r.movie().getGenres().size());
        return new RetrievalResult(query, c, model, embeddings.isSemantic(), top);
    }

    /** Looks up the movie mentioned as a reference so callers can describe it. */
    @Transactional(readOnly = true)
    public Optional<Movie> referenceMovie(QueryConstraints c) {
        return c.referenceMovieId() == null ? Optional.empty() : movies.findById(c.referenceMovieId());
    }

    static boolean passes(Movie m, QueryConstraints c, MaturityLevel maturity) {
        if (c.maxRuntime() != null && m.getDurationMinutes() > c.maxRuntime()) return false;
        if (c.minRuntime() != null && m.getDurationMinutes() < c.minRuntime()) return false;
        if (c.minYear() != null && m.getReleaseYear() < c.minYear()) return false;
        if (c.maxYear() != null && m.getReleaseYear() > c.maxYear()) return false;
        if (c.familyFriendly() && !MaturityLevel.KIDS.allows(m.getContentRating())) return false;
        return maturity == null || maturity.allows(m.getContentRating());
    }

    private static boolean sharesToken(String content, Set<String> queryTokens) {
        if (queryTokens.isEmpty()) return true;
        for (String t : TextNormalizer.tokens(content)) {
            if (queryTokens.contains(t)) return true;
        }
        return false;
    }
}
