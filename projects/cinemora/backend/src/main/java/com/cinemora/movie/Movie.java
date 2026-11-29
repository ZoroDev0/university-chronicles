package com.cinemora.movie;

import com.cinemora.common.Auditable;
import com.cinemora.genre.Genre;
import com.cinemora.streaming.VideoAsset;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;

@Entity
@Table(name = "movies")
public class Movie extends Auditable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "release_year", nullable = false)
    private int releaseYear;

    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes;

    @Column(nullable = false, precision = 3, scale = 1)
    private BigDecimal rating = BigDecimal.ZERO;

    @Column(name = "poster_url", length = 500)
    private String posterUrl;

    @Column(name = "backdrop_url", length = 500)
    private String backdropUrl;

    @Column(name = "trailer_url", length = 500)
    private String trailerUrl;

    /** Primary playback source (HLS manifest or MP4). Never exposed publicly; see StreamingService. */
    @Column(name = "video_url", length = 500)
    private String videoUrl;

    @Column(nullable = false, length = 40)
    private String language = "English";

    @Column(name = "content_rating", nullable = false, length = 10)
    private String contentRating = "PG-13";

    @Column(length = 200)
    private String director;

    @Column(name = "cast_members", length = 500)
    private String castMembers;

    @Column(length = 500)
    private String themes;

    @Column(length = 300)
    private String mood;

    @Column(nullable = false)
    private boolean featured;

    @Column(nullable = false)
    private boolean trending;

    @Column(nullable = false)
    private int popularity;

    @Column(name = "view_count", nullable = false)
    private long viewCount;

    @ManyToMany
    @JoinTable(name = "movie_genres",
            joinColumns = @JoinColumn(name = "movie_id"),
            inverseJoinColumns = @JoinColumn(name = "genre_id"))
    @OrderBy("name ASC")
    private Set<Genre> genres = new LinkedHashSet<>();

    @OneToMany(mappedBy = "movie", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC, id ASC")
    private List<VideoAsset> videoAssets = new ArrayList<>();

    public Movie() {}

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public int getReleaseYear() { return releaseYear; }
    public int getDurationMinutes() { return durationMinutes; }
    public BigDecimal getRating() { return rating; }
    public String getPosterUrl() { return posterUrl; }
    public String getBackdropUrl() { return backdropUrl; }
    public String getTrailerUrl() { return trailerUrl; }
    public String getVideoUrl() { return videoUrl; }
    public String getLanguage() { return language; }
    public String getContentRating() { return contentRating; }
    public String getDirector() { return director; }
    public String getCastMembers() { return castMembers; }
    public String getThemes() { return themes; }
    public String getMood() { return mood; }
    public boolean isFeatured() { return featured; }
    public boolean isTrending() { return trending; }
    public int getPopularity() { return popularity; }
    public long getViewCount() { return viewCount; }
    public Set<Genre> getGenres() { return genres; }
    public List<VideoAsset> getVideoAssets() { return videoAssets; }

    public void setTitle(String title) { this.title = title; }
    public void setDescription(String description) { this.description = description; }
    public void setReleaseYear(int releaseYear) { this.releaseYear = releaseYear; }
    public void setDurationMinutes(int durationMinutes) { this.durationMinutes = durationMinutes; }
    public void setRating(BigDecimal rating) { this.rating = rating; }
    public void setPosterUrl(String posterUrl) { this.posterUrl = posterUrl; }
    public void setBackdropUrl(String backdropUrl) { this.backdropUrl = backdropUrl; }
    public void setTrailerUrl(String trailerUrl) { this.trailerUrl = trailerUrl; }
    public void setVideoUrl(String videoUrl) { this.videoUrl = videoUrl; }
    public void setLanguage(String language) { this.language = language; }
    public void setContentRating(String contentRating) { this.contentRating = contentRating; }
    public void setDirector(String director) { this.director = director; }
    public void setCastMembers(String castMembers) { this.castMembers = castMembers; }
    public void setThemes(String themes) { this.themes = themes; }
    public void setMood(String mood) { this.mood = mood; }
    public void setFeatured(boolean featured) { this.featured = featured; }
    public void setTrending(boolean trending) { this.trending = trending; }
    public void setPopularity(int popularity) { this.popularity = popularity; }
    public void setGenres(Set<Genre> genres) { this.genres = genres; }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Movie other)) return false;
        return id != null && id.equals(other.id);
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(getClass());
    }
}
