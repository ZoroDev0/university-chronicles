package com.cinemora.movie;

import com.cinemora.genre.Genre;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Subquery;
import java.util.Locale;
import org.springframework.data.jpa.domain.Specification;

/** Composable filters for catalogue queries. Each returns null when the filter is not set. */
final class MovieSpecifications {

    private MovieSpecifications() {}

    static Specification<Movie> matchesText(String q) {
        if (q == null || q.isBlank()) return null;
        String like = "%" + escape(q.trim().toLowerCase(Locale.ROOT)) + "%";
        return (root, query, cb) -> cb.or(
                cb.like(cb.lower(root.get("title")), like, '\\'),
                cb.like(cb.lower(root.get("director")), like, '\\'),
                cb.like(cb.lower(root.get("castMembers")), like, '\\'),
                cb.like(cb.lower(root.get("themes")), like, '\\'));
    }

    /** Matches by genre id or slug using a subquery, so paging stays correct (no duplicate rows). */
    static Specification<Movie> inGenre(Long genreId, String genreSlug) {
        if (genreId == null && (genreSlug == null || genreSlug.isBlank())) return null;
        return (root, query, cb) -> {
            Subquery<Long> sub = query.subquery(Long.class);
            var m = sub.from(Movie.class);
            Join<Movie, Genre> g = m.join("genres");
            sub.select(m.get("id")).where(genreId != null
                    ? cb.equal(g.get("id"), genreId)
                    : cb.equal(g.get("slug"), genreSlug.toLowerCase(Locale.ROOT)));
            return root.get("id").in(sub);
        };
    }

    static Specification<Movie> releasedIn(Integer year) {
        if (year == null) return null;
        return (root, query, cb) -> cb.equal(root.get("releaseYear"), year);
    }

    static Specification<Movie> maxDuration(Integer minutes) {
        if (minutes == null) return null;
        return (root, query, cb) -> cb.le(root.get("durationMinutes"), minutes);
    }

    private static String escape(String s) {
        return s.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
