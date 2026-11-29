package com.cinemora.ai.vector;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import org.hibernate.annotations.CreationTimestamp;

/** One embedded chunk of a movie's semantic document. */
@Entity
@Table(name = "movie_embeddings")
public class MovieEmbedding {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "movie_id", nullable = false)
    private Long movieId;

    @Column(name = "chunk_index", nullable = false)
    private int chunkIndex;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @Column(nullable = false, columnDefinition = "LONGBLOB")
    private byte[] embedding;

    @Column(nullable = false)
    private int dimensions;

    @Column(name = "embedding_model", nullable = false, length = 100)
    private String embeddingModel;

    @Column(name = "content_hash", nullable = false, length = 64)
    private String contentHash;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected MovieEmbedding() {}

    public MovieEmbedding(Long movieId, int chunkIndex, String content, byte[] embedding, int dimensions,
                          String embeddingModel, String contentHash) {
        this.movieId = movieId;
        this.chunkIndex = chunkIndex;
        this.content = content;
        this.embedding = embedding;
        this.dimensions = dimensions;
        this.embeddingModel = embeddingModel;
        this.contentHash = contentHash;
    }

    public Long getId() { return id; }
    public Long getMovieId() { return movieId; }
    public int getChunkIndex() { return chunkIndex; }
    public String getContent() { return content; }
    public byte[] getEmbedding() { return embedding; }
    public int getDimensions() { return dimensions; }
    public String getEmbeddingModel() { return embeddingModel; }
    public String getContentHash() { return contentHash; }
}
