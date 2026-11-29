package com.cinemora.movie;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.lessThanOrEqualTo;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.cinemora.IntegrationTestSupport;
import com.cinemora.genre.GenreRepository;
import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;

class MovieApiTest extends IntegrationTestSupport {

    @Autowired MovieRepository movieRepository;
    @Autowired GenreRepository genreRepository;

    @Test
    void seedDataProvidesAtLeastTwentyMovies() throws Exception {
        mvc.perform(get("/api/movies").param("size", "5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(5))
                .andExpect(jsonPath("$.totalElements").value(greaterThanOrEqualTo(20)))
                .andExpect(jsonPath("$.page").value(0));
    }

    @Test
    void paginationAndSortingWork() throws Exception {
        String body = mvc.perform(get("/api/movies").param("sort", "year,asc").param("size", "3").param("page", "1"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        JsonNode content = read(body).get("content");
        assertThat(content.size()).isEqualTo(3);
        assertThat(content.get(0).get("releaseYear").asInt()).isLessThanOrEqualTo(content.get(2).get("releaseYear").asInt());
    }

    @Test
    void invalidSortAndPageSizeAreRejected() throws Exception {
        mvc.perform(get("/api/movies").param("sort", "password")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/movies").param("size", "1000")).andExpect(status().isBadRequest());
    }

    @Test
    void searchMatchesTitleDirectorAndCast() throws Exception {
        mvc.perform(get("/api/movies/search").param("q", "interstellar"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].title").value("Interstellar"));
        mvc.perform(get("/api/movies/search").param("q", "Villeneuve"))
                .andExpect(jsonPath("$.content[*].title").value(hasItem("Arrival")));
        mvc.perform(get("/api/movies/search").param("q", "keanu"))
                .andExpect(jsonPath("$.content[*].title").value(hasItem("John Wick")));
    }

    @Test
    void genreFilterReturnsOnlyThatGenre() throws Exception {
        Long scifi = genreRepository.findBySlug("sci-fi").orElseThrow().getId();
        mvc.perform(get("/api/movies/genre/" + scifi).param("size", "50"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].genres").value(everyItem(hasItem("Sci-Fi"))));
        mvc.perform(get("/api/movies").param("genre", "animation").param("size", "50"))
                .andExpect(jsonPath("$.content[*].title").value(hasItem("Spirited Away")));
        mvc.perform(get("/api/movies/genre/999999")).andExpect(status().isNotFound());
    }

    @Test
    void maxDurationFilterIsApplied() throws Exception {
        mvc.perform(get("/api/movies").param("maxDuration", "100").param("size", "50"))
                .andExpect(jsonPath("$.content[*].durationMinutes").value(everyItem(lessThanOrEqualTo(100))));
    }

    @Test
    void featuredAndTrendingEndpointsReturnFlaggedMovies() throws Exception {
        mvc.perform(get("/api/movies/featured"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].featured").value(everyItem(org.hamcrest.Matchers.is(true))))
                .andExpect(jsonPath("$.length()").value(greaterThanOrEqualTo(1)));
        mvc.perform(get("/api/movies/trending").param("limit", "5"))
                .andExpect(jsonPath("$.length()").value(5))
                .andExpect(jsonPath("$[*].trending").value(everyItem(org.hamcrest.Matchers.is(true))));
    }

    @Test
    void detailExposesMetadataButNeverThePlaybackUrl() throws Exception {
        Long id = movieRepository.findAll().stream().filter(m -> m.getTitle().equals("Inception")).findFirst()
                .orElseThrow().getId();
        String body = mvc.perform(get("/api/movies/" + id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Inception"))
                .andExpect(jsonPath("$.director").value("Christopher Nolan"))
                .andExpect(jsonPath("$.playable").value(true))
                .andReturn().getResponse().getContentAsString();
        assertThat(body).doesNotContain("videoUrl").doesNotContain(".m3u8");
    }

    @Test
    void unknownMovieReturns404WithErrorBody() throws Exception {
        mvc.perform(get("/api/movies/987654"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    void similarMoviesExcludeTheSeed() throws Exception {
        Long id = movieRepository.findAll().stream().filter(m -> m.getTitle().equals("Interstellar")).findFirst()
                .orElseThrow().getId();
        mvc.perform(get("/api/movies/" + id + "/similar").param("limit", "5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(5))
                .andExpect(jsonPath("$[*].id").value(org.hamcrest.Matchers.not(hasItem(id.intValue()))));
    }

    @Test
    void streamingRequiresAuthenticationAndReturnsAllowListedSources() throws Exception {
        Long id = movieRepository.findAll().get(0).getId();
        mvc.perform(get("/api/stream/movies/" + id)).andExpect(status().isUnauthorized());

        String token = newUserToken();
        mvc.perform(get("/api/stream/movies/" + id).header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sources.length()").value(greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.sources[0].url").value(org.hamcrest.Matchers.startsWith("https://")))
                .andExpect(jsonPath("$.demoMedia").value(true))
                .andExpect(jsonPath("$.trackProgress").value(true));
    }
}
