package com.cinemora.genre;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface GenreRepository extends JpaRepository<Genre, Long> {

    Optional<Genre> findBySlug(String slug);

    boolean existsBySlug(String slug);

    boolean existsByNameIgnoreCase(String name);

    @Query(value = "select count(*) from movie_genres where genre_id = :genreId", nativeQuery = true)
    long countMovies(Long genreId);
}
