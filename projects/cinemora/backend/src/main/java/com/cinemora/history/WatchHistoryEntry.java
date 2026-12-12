package com.cinemora.history;

import com.cinemora.movie.Movie;
import com.cinemora.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

/** One viewing session; appended each time playback starts. */
@Entity
@Table(name = "watch_history")
public class WatchHistoryEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "movie_id", nullable = false)
    private Movie movie;

    @CreationTimestamp
    @Column(name = "started_at", nullable = false, updatable = false)
    private Instant startedAt;

    @Column(name = "last_position", nullable = false)
    private int lastPosition;

    @Column(nullable = false)
    private boolean completed;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected WatchHistoryEntry() {}

    public WatchHistoryEntry(User user, Movie movie, int startPosition) {
        this.user = user;
        this.movie = movie;
        this.lastPosition = startPosition;
    }

    public Long getId() { return id; }
    public Movie getMovie() { return movie; }
    public Instant getStartedAt() { return startedAt; }
    public int getLastPosition() { return lastPosition; }
    public boolean isCompleted() { return completed; }
    public Instant getUpdatedAt() { return updatedAt; }

    public void update(int position, boolean completed) {
        this.lastPosition = position;
        this.completed = this.completed || completed;
    }
}
