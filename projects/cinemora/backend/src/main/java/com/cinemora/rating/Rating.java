package com.cinemora.rating;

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

/** A viewer's 1-5 star rating of a movie. */
@Entity
@Table(name = "ratings")
public class Rating extends Auditable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "movie_id", nullable = false)
    private Movie movie;

    @Column(nullable = false)
    private int score;

    protected Rating() {}

    public Rating(User user, Movie movie, int score) {
        this.user = user;
        this.movie = movie;
        this.score = score;
    }

    public Long getId() { return id; }
    public int getScore() { return score; }
    public void setScore(int score) { this.score = score; }
}
