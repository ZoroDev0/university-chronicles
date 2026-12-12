package com.cinemora.ai.vector;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.LongPredicate;

/** Storage and similarity search for movie chunk embeddings, independent of where vectors physically live. */
public interface VectorStore {

    record Chunk(Long movieId, int chunkIndex, String content, float[] vector, String contentHash) {}

    record Match(Long movieId, int chunkIndex, String content, double score) {}

    /** Atomically replaces every chunk stored for the movie under the given model. */
    void upsertMovie(Long movieId, String model, List<Chunk> chunks);

    void deleteMovie(Long movieId);

    /** Top-k chunks by cosine similarity, restricted to movies accepted by the filter. */
    List<Match> search(float[] query, String model, int topK, LongPredicate movieFilter);

    /** Mean of a movie's chunk vectors (its overall "position" in embedding space). */
    Optional<float[]> movieCentroid(Long movieId, String model);

    /** movieId -> content hash of chunk 0, used to skip re-embedding unchanged movies. */
    Map<Long, String> contentHashes(String model);

    long size(String model);
}
