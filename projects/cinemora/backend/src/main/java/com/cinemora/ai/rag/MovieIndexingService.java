package com.cinemora.ai.rag;

import com.cinemora.ai.embedding.EmbeddingService;
import com.cinemora.ai.vector.MovieEmbeddingRepository;
import com.cinemora.ai.vector.VectorStore;
import com.cinemora.config.CinemoraProperties;
import com.cinemora.movie.Movie;
import com.cinemora.movie.MovieChangedEvent;
import com.cinemora.movie.MovieRepository;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Embedding-generation and vector-storage steps of the pipeline. Runs once at start-up (only re-embedding
 * movies whose document changed) and incrementally whenever an admin edits the catalogue.
 */
@Service
public class MovieIndexingService {

    private static final Logger log = LoggerFactory.getLogger(MovieIndexingService.class);

    public record IndexReport(String model, int indexed, int skipped, int chunks, long millis) {}

    private final MovieRepository movies;
    private final MovieDocumentBuilder documents;
    private final EmbeddingService embeddings;
    private final VectorStore vectorStore;
    private final MovieEmbeddingRepository embeddingRepository;
    private final TransactionTemplate tx;
    private final CinemoraProperties props;
    private final AtomicBoolean ready = new AtomicBoolean(false);

    /** Movies embedded per provider request during bulk indexing. */
    private static final int BATCH_MOVIES = 10;

    public MovieIndexingService(MovieRepository movies, MovieDocumentBuilder documents, EmbeddingService embeddings,
                                VectorStore vectorStore, MovieEmbeddingRepository embeddingRepository,
                                TransactionTemplate tx, CinemoraProperties props) {
        this.movies = movies;
        this.documents = documents;
        this.embeddings = embeddings;
        this.vectorStore = vectorStore;
        this.embeddingRepository = embeddingRepository;
        this.tx = tx;
        this.props = props;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onStartup() {
        if (props.ai() != null && !props.ai().indexOnStartup()) {
            ready.set(true);
            return;
        }
        try {
            IndexReport report = reindexAll(false);
            log.info("RAG index ready: model={} indexed={} skipped={} chunks={} in {} ms",
                    report.model(), report.indexed(), report.skipped(), report.chunks(), report.millis());
        } catch (RuntimeException e) {
            log.error("Initial RAG indexing failed; AI assistant will retry on demand", e);
        } finally {
            ready.set(true);
        }
    }

    public boolean isReady() {
        return ready.get();
    }

    /** Indexes the whole catalogue. With {@code force=false} unchanged movies are skipped. */
    public IndexReport reindexAll(boolean force) {
        Instant start = Instant.now();
        String model = embeddings.modelId();
        Integer purged = tx.execute(s -> embeddingRepository.deleteOtherModels(model));
        if (purged != null && purged > 0) {
            log.info("Removed {} embeddings produced by a previous model", purged);
        }
        Map<Long, String> existing = vectorStore.contentHashes(model);
        List<Movie> all = tx.execute(s -> {
            List<Movie> list = movies.findAll();
            list.forEach(m -> m.getGenres().size()); // initialise lazy collection inside the transaction
            return list;
        });
        int indexed = 0, skipped = 0, chunks = 0;
        List<Movie> pending = new ArrayList<>();
        for (Movie m : all) {
            if (!force && documents.contentHash(m).equals(existing.get(m.getId()))) {
                skipped++;
            } else {
                pending.add(m);
            }
        }
        // Embed several movies per provider request: remote embedding APIs are latency-bound, not size-bound.
        for (int i = 0; i < pending.size(); i += BATCH_MOVIES) {
            List<Movie> batch = pending.subList(i, Math.min(i + BATCH_MOVIES, pending.size()));
            chunks += embedAndStore(batch);
            indexed += batch.size();
        }
        return new IndexReport(model, indexed, skipped, chunks, Duration.between(start, Instant.now()).toMillis());
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onMovieChanged(MovieChangedEvent event) {
        try {
            if (event.deleted()) {
                vectorStore.deleteMovie(event.movieId());
                return;
            }
            movies.findById(event.movieId()).ifPresent(m -> {
                m.getGenres().size();
                embedAndStore(m, documents.contentHash(m));
            });
        } catch (RuntimeException e) {
            log.error("Failed to re-index movie {}", event.movieId(), e);
        }
    }

    private int embedAndStore(Movie m, String hash) {
        return embedAndStore(List.of(m));
    }

    /** Embeds all chunks of the given movies in a single provider call, then stores them per movie. */
    private int embedAndStore(List<Movie> batch) {
        List<String> texts = new ArrayList<>();
        List<Integer> owners = new ArrayList<>();
        for (int k = 0; k < batch.size(); k++) {
            for (String chunk : documents.chunks(batch.get(k))) {
                texts.add(chunk);
                owners.add(k);
            }
        }
        List<float[]> vectors = embeddings.embedAll(texts);
        int stored = 0;
        for (int k = 0; k < batch.size(); k++) {
            Movie m = batch.get(k);
            String hash = documents.contentHash(m);
            List<VectorStore.Chunk> chunks = new ArrayList<>();
            int index = 0;
            for (int t = 0; t < texts.size(); t++) {
                if (owners.get(t) == k) {
                    chunks.add(new VectorStore.Chunk(m.getId(), index++, texts.get(t), vectors.get(t), hash));
                }
            }
            tx.executeWithoutResult(s -> vectorStore.upsertMovie(m.getId(), embeddings.modelId(), chunks));
            stored += chunks.size();
        }
        return stored;
    }
}
