package com.cinemora.movie;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.cinemora.common.BadRequestException;
import com.cinemora.common.NotFoundException;
import com.cinemora.genre.GenreRepository;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

/** Pure unit tests for MovieService (repositories mocked). */
class MovieServiceTest {

    private MovieRepository movies;
    private GenreRepository genres;
    private MovieService service;

    @BeforeEach
    void setUp() {
        movies = mock(MovieRepository.class);
        genres = mock(GenreRepository.class);
        service = new MovieService(movies, genres);
    }

    @Test
    void defaultSortIsPopularityDescending() {
        Sort sort = MovieService.parseSort(null);
        assertThat(sort.getOrderFor("popularity")).isNotNull();
        assertThat(sort.getOrderFor("popularity").isDescending()).isTrue();
    }

    @Test
    void sortAliasesMapToEntityFields() {
        assertThat(MovieService.parseSort("year,desc").getOrderFor("releaseYear").isDescending()).isTrue();
        assertThat(MovieService.parseSort("rating").getOrderFor("rating").isAscending()).isTrue();
    }

    @Test
    void unknownSortFieldIsRejected() {
        assertThatThrownBy(() -> MovieService.parseSort("passwordHash")).isInstanceOf(BadRequestException.class);
    }

    @Test
    void pageSizeIsBounded() {
        assertThatThrownBy(() -> MovieService.pageable(0, 0, null)).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> MovieService.pageable(-1, 10, null)).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> MovieService.pageable(0, 101, null)).isInstanceOf(BadRequestException.class);
        assertThat(MovieService.pageable(2, 10, null).getOffset()).isEqualTo(20);
    }

    @Test
    void blankSearchQueryIsRejected() {
        assertThatThrownBy(() -> service.search("  ", 0, 10, null)).isInstanceOf(BadRequestException.class);
    }

    @Test
    void missingMovieThrowsNotFound() {
        when(movies.findById(42L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.get(42L)).isInstanceOf(NotFoundException.class).hasMessageContaining("42");
    }

    @Test
    void byGenreChecksGenreExists() {
        when(genres.existsById(7L)).thenReturn(false);
        assertThatThrownBy(() -> service.byGenre(7L, 0, 10, null)).isInstanceOf(NotFoundException.class);
    }

    @Test
    @SuppressWarnings("unchecked")
    void listMapsEntitiesToSummaries() {
        Movie m = new Movie();
        m.setTitle("Test Movie");
        m.setDescription("A test.");
        m.setReleaseYear(2020);
        m.setDurationMinutes(100);
        m.setRating(new BigDecimal("7.5"));
        when(movies.findAll(any(Specification.class), any(Pageable.class))).thenReturn(new PageImpl<>(List.of(m)));

        var page = service.list(new MovieQuery(null, null, null, null, null), 0, 10, null);

        assertThat(page.content()).hasSize(1);
        assertThat(page.content().get(0).title()).isEqualTo("Test Movie");
        assertThat(page.totalElements()).isEqualTo(1);
    }
}
