package com.cinemora.history;

import com.cinemora.common.Auditable;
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

/** Current resume point for a (user, movie) pair. */
@Entity
@Table(name = "playback_progress")
public class PlaybackProgress extends Auditable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "movie_id", nullable = false)
    private Movie movie;

    @Column(name = "position_seconds", nullable = false)
    private int positionSeconds;

    @Column(name = "duration_seconds", nullable = false)
    private int durationSeconds;

    @Column(nullable = false)
    private boolean completed;

    protected PlaybackProgress() {}

    public PlaybackProgress(User user, Movie movie) {
        this.user = user;
        this.movie = movie;
    }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public Movie getMovie() { return movie; }
    public int getPositionSeconds() { return positionSeconds; }
    public int getDurationSeconds() { return durationSeconds; }
    public boolean isCompleted() { return completed; }

    public void update(int positionSeconds, int durationSeconds, boolean completed) {
        this.positionSeconds = positionSeconds;
        if (durationSeconds > 0) {
            this.durationSeconds = durationSeconds;
        }
        this.completed = completed;
    }
}
