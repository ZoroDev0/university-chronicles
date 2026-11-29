package com.cinemora.ai;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.cinemora.IntegrationTestSupport;
import com.cinemora.ai.rag.RetrievalService;
import com.cinemora.genre.Genre;
import com.cinemora.movie.Movie;
import com.cinemora.movie.MovieRepository;
import com.cinemora.profile.MaturityLevel;
import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.transaction.annotation.Transactional;

/** Exercises the real RAG retrieval path over the seeded catalogue with the offline embedding model. */
class AiRetrievalTest extends IntegrationTestSupport {

    @Autowired RetrievalService retrieval;
    @Autowired MovieRepository movies;

    private List<String> titles(String query) {
        return retrieval.retrieve(query, 6, MaturityLevel.ADULT).movies().stream()
                .map(r -> r.movie().getTitle()).toList();
    }

    @Test
    void revengeQueryFindsRevengeStories() {
        List<String> found = titles("Find movies about revenge");
        assertThat(found).isNotEmpty();
        assertThat(found.subList(0, Math.min(4, found.size())))
                .containsAnyOf("John Wick", "Kill Bill: Vol. 1", "Gladiator", "Dune: Part Two");
    }

    @Test
    void similarToInterstellarExcludesInterstellarAndFindsSpaceFilms() {
        RetrievalService.RetrievalResult r = retrieval.retrieve("Recommend a movie similar to Interstellar", 6, MaturityLevel.ADULT);
        List<String> found = r.movies().stream().map(m -> m.movie().getTitle()).toList();
        assertThat(r.constraints().referenceTitle()).isEqualTo("Interstellar");
        assertThat(found).doesNotContain("Interstellar");
        assertThat(found).containsAnyOf("The Martian", "Gravity", "Arrival", "Dune", "Inception");
    }

    @Test
    @Transactional
    void runtimeConstraintIsEnforcedExactly() {
        RetrievalService.RetrievalResult r = retrieval.retrieve("Recommend an action movie under two hours", 6, MaturityLevel.ADULT);
        assertThat(r.constraints().maxRuntime()).isEqualTo(120);
        assertThat(r.movies()).isNotEmpty();
        assertThat(r.movies()).allSatisfy(m -> assertThat(m.movie().getDurationMinutes()).isLessThanOrEqualTo(120));
        Set<String> topGenres = r.movies().get(0).movie().getGenres().stream().map(Genre::getName).collect(Collectors.toSet());
        assertThat(topGenres).contains("Action");
    }

    @Test
    void happyEndingAndFemaleProtagonistQueriesUseThemesAndMood() {
        assertThat(titles("Suggest an emotional movie with a happy ending"))
                .containsAnyOf("The Shawshank Redemption", "Coco", "Up", "Inside Out", "Spirited Away");
        assertThat(titles("Find movies with a strong female protagonist"))
                .containsAnyOf("Mad Max: Fury Road", "Kill Bill: Vol. 1", "Arrival", "Wonder Woman", "Gravity");
    }

    @Test
    @Transactional
    void sciFiFanQueryReturnsSciFi() {
        RetrievalService.RetrievalResult r = retrieval.retrieve("Suggest a movie for a science-fiction fan", 5, MaturityLevel.ADULT);
        assertThat(r.movies()).isNotEmpty();
        assertThat(r.movies()).allSatisfy(m -> assertThat(
                m.movie().getGenres().stream().map(Genre::getName).toList()).contains("Sci-Fi"));
    }

    @Test
    void irrelevantQueryReturnsNothingInsteadOfGuessing() {
        assertThat(titles("zxqv plumbing invoice spreadsheet")).isEmpty();
    }

    @Test
    void retrievedMoviesAlwaysExistInTheDatabase() {
        Set<Long> ids = movies.findAll().stream().map(Movie::getId).collect(Collectors.toSet());
        retrieval.retrieve("dark crime drama with a twist", 8, MaturityLevel.ADULT).movies()
                .forEach(m -> assertThat(ids).contains(m.movie().getId()));
    }

    @Test
    @Transactional
    void kidsProfileNeverRetrievesAdultRatedTitles() {
        RetrievalService.RetrievalResult r = retrieval.retrieve("revenge violence crime", 10, MaturityLevel.KIDS);
        assertThat(r.movies()).allSatisfy(m -> assertThat(m.movie().getContentRating()).isIn("G", "PG"));
    }

    @Test
    void chatApiRunsInLabelledDemoModeWithGroundedReferences() throws Exception {
        String token = newUserToken();
        String body = json.writeValueAsString(Map.of("message", "Find movies about revenge"));
        String response = mvc.perform(post("/api/ai/chat").header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mode").value("DEMO_FALLBACK"))
                .andExpect(jsonPath("$.reply.content").value(org.hamcrest.Matchers.startsWith("Demo mode")))
                .andExpect(jsonPath("$.retrieval.embeddingModel").value("local-hashing-v1"))
                .andReturn().getResponse().getContentAsString();
        JsonNode root = read(response);
        Set<Long> catalogue = movies.findAll().stream().map(Movie::getId).collect(Collectors.toSet());
        assertThat(root.get("reply").get("references").size()).isGreaterThan(0);
        root.get("reply").get("references").forEach(ref -> assertThat(catalogue).contains(ref.get("id").asLong()));

        long sessionId = root.get("sessionId").asLong();
        mvc.perform(get("/api/ai/sessions").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(jsonPath("$[0].id").value(sessionId));
        mvc.perform(get("/api/ai/sessions/" + sessionId + "/messages").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].role").value("USER"))
                .andExpect(jsonPath("$[1].role").value("ASSISTANT"))
                .andExpect(jsonPath("$[1].mode").value("DEMO_FALLBACK"));
    }

    @Test
    void chatSaysSoWhenNothingMatches() throws Exception {
        String token = newUserToken();
        String body = json.writeValueAsString(Map.of("message", "zxqv plumbing invoice spreadsheet"));
        mvc.perform(post("/api/ai/chat").header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reply.references.length()").value(0))
                .andExpect(jsonPath("$.reply.content").value(org.hamcrest.Matchers.containsString("couldn't find any movies")));
    }

    @Test
    void chatSessionsArePrivateToTheirOwner() throws Exception {
        String alice = newUserToken();
        String bob = newUserToken();
        String response = mvc.perform(post("/api/ai/chat").header(HttpHeaders.AUTHORIZATION, bearer(alice))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"message\":\"space adventure\"}"))
                .andReturn().getResponse().getContentAsString();
        long sessionId = read(response).get("sessionId").asLong();
        mvc.perform(get("/api/ai/sessions/" + sessionId + "/messages").header(HttpHeaders.AUTHORIZATION, bearer(bob)))
                .andExpect(status().isNotFound());
        mvc.perform(post("/api/ai/chat").header(HttpHeaders.AUTHORIZATION, bearer(bob))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"sessionId\":" + sessionId + ",\"message\":\"hijack\"}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void statusEndpointReportsDemoMode() throws Exception {
        mvc.perform(get("/api/ai/status"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.llmEnabled").value(false))
                .andExpect(jsonPath("$.mode").value("DEMO_FALLBACK"))
                .andExpect(jsonPath("$.indexedChunks").value(org.hamcrest.Matchers.greaterThan(0)));
    }
}
