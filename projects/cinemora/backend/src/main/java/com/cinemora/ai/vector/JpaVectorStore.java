package com.cinemora.ai.vector;

import com.cinemora.ai.embedding.VectorMath;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.PriorityQueue;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.LongPredicate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Vector store backed by the {@code movie_embeddings} MySQL table (the durable source of truth) with an
 * in-memory index for brute-force cosine search. For a catalogue of thousands of titles brute force is
 * sub-millisecond; a dedicated vector database could replace this class behind the same interface.
 */
@Component
public class JpaVectorStore implements VectorStore {

    private record Cached(Long movieId, int chunkIndex, String content, float[] vector, String hash) {}

    private final MovieEmbeddingRepository repository;
    /** model -> movieId -> chunks */
    private final Map<String, Map<Long, List<Cached>>> cache = new ConcurrentHashMap<>();

    public JpaVectorStore(MovieEmbeddingRepository repository) {
        this.repository = repository;
    }

    @Override
    @Transactional
    public void upsertMovie(Long movieId, String model, List<Chunk> chunks) {
        repository.deleteByMovieId(movieId);
        repository.flush();
        List<Cached> cached = new ArrayList<>();
        for (Chunk c : chunks) {
            repository.save(new MovieEmbedding(movieId, c.chunkIndex(), c.content(), VectorMath.toBytes(c.vector()),
                    c.vector().length, model, c.contentHash()));
            cached.add(new Cached(movieId, c.chunkIndex(), c.content(), c.vector(), c.contentHash()));
        }
        cache.values().forEach(m -> m.remove(movieId));
        index(model).put(movieId, List.copyOf(cached));
    }

    @Override
    @Transactional
    public void deleteMovie(Long movieId) {
        repository.deleteByMovieId(movieId);
        cache.values().forEach(m -> m.remove(movieId));
    }

    @Override
    public List<Match> search(float[] query, String model, int topK, LongPredicate movieFilter) {
        PriorityQueue<Match> best = new PriorityQueue<>(Comparator.comparingDouble(Match::score));
        for (List<Cached> chunks : index(model).values()) {
            for (Cached c : chunks) {
                if (!movieFilter.test(c.movieId())) continue;
                double score = VectorMath.cosine(query, c.vector());
                if (best.size() < topK) {
                    best.add(new Match(c.movieId(), c.chunkIndex(), c.content(), score));
                } else if (score > best.peek().score()) {
                    best.poll();
                    best.add(new Match(c.movieId(), c.chunkIndex(), c.content(), score));
                }
            }
        }
        List<Match> out = new ArrayList<>(best);
        out.sort(Comparator.comparingDouble(Match::score).reversed());
        return out;
    }

    @Override
    public Optional<float[]> movieCentroid(Long movieId, String model) {
        List<Cached> chunks = index(model).get(movieId);
        if (chunks == null || chunks.isEmpty()) return Optional.empty();
        List<float[]> vectors = chunks.stream().map(Cached::vector).toList();
        List<Double> weights = chunks.stream().map(c -> 1.0).toList();
        return Optional.of(VectorMath.blend(vectors, weights));
    }

    @Override
    public Map<Long, String> contentHashes(String model) {
        Map<Long, String> out = new HashMap<>();
        index(model).forEach((movieId, chunks) -> chunks.stream()
                .filter(c -> c.chunkIndex() == 0).findFirst().ifPresent(c -> out.put(movieId, c.hash())));
        return out;
    }

    @Override
    public long size(String model) {
        return index(model).values().stream().mapToLong(List::size).sum();
    }

    /** Lazily loads a model's vectors from the database the first time it is used. */
    private Map<Long, List<Cached>> index(String model) {
        return cache.computeIfAbsent(model, m -> {
            Map<Long, List<Cached>> byMovie = new ConcurrentHashMap<>();
            Map<Long, List<Cached>> tmp = new HashMap<>();
            for (MovieEmbedding e : repository.findByEmbeddingModel(m)) {
                tmp.computeIfAbsent(e.getMovieId(), k -> new ArrayList<>()).add(new Cached(e.getMovieId(),
                        e.getChunkIndex(), e.getContent(), VectorMath.fromBytes(e.getEmbedding()), e.getContentHash()));
            }
            tmp.forEach((k, v) -> byMovie.put(k, List.copyOf(v)));
            return byMovie;
        });
    }
}
