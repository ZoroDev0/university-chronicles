package com.cinemora.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.cinemora.IntegrationTestSupport;
import com.cinemora.ai.vector.VectorStore;
import com.cinemora.ai.embedding.EmbeddingService;
import com.cinemora.genre.GenreRepository;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;

class AdminAuthorizationTest extends IntegrationTestSupport {

    @Autowired GenreRepository genres;
    @Autowired VectorStore vectorStore;
    @Autowired EmbeddingService embeddings;

    private Map<String, Object> movieBody(String title) {
        Map<String, Object> body = new HashMap<>();
        body.put("title", title);
        body.put("description", "A lighthouse keeper discovers the sea is singing to her.");
        body.put("releaseYear", 2025);
        body.put("durationMinutes", 98);
        body.put("rating", 7.2);
        body.put("language", "English");
        body.put("contentRating", "PG");
        body.put("themes", "lighthouse, ocean, loneliness");
        body.put("mood", "dreamy, quiet");
        body.put("videoUrl", "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8");
        body.put("featured", false);
        body.put("trending", false);
        body.put("genreIds", List.of(genres.findBySlug("drama").orElseThrow().getId()));
        return body;
    }

    @Test
    void anonymousGets401AndUserGets403OnAdminApis() throws Exception {
        mvc.perform(get("/api/admin/dashboard")).andExpect(status().isUnauthorized());

        String user = newUserToken();
        mvc.perform(get("/api/admin/dashboard").header(HttpHeaders.AUTHORIZATION, bearer(user)))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/admin/movies").header(HttpHeaders.AUTHORIZATION, bearer(user))
                        .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(movieBody("Nope"))))
                .andExpect(status().isForbidden());
        mvc.perform(delete("/api/admin/movies/1").header(HttpHeaders.AUTHORIZATION, bearer(user)))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminCanSeeDashboard() throws Exception {
        String admin = newAdminToken();
        mvc.perform(get("/api/admin/dashboard").header(HttpHeaders.AUTHORIZATION, bearer(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalMovies").isNumber())
                .andExpect(jsonPath("$.totalUsers").isNumber())
                .andExpect(jsonPath("$.popularMovies").isArray());
    }

    @Test
    void adminMovieLifecycleIsReflectedInCatalogueAndVectorIndex() throws Exception {
        String admin = newAdminToken();
        String created = mvc.perform(post("/api/admin/movies").header(HttpHeaders.AUTHORIZATION, bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(movieBody("The Singing Sea"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.videoUrl").exists())
                .andReturn().getResponse().getContentAsString();
        long id = read(created).get("id").asLong();

        mvc.perform(get("/api/movies/" + id)).andExpect(status().isOk())
                .andExpect(jsonPath("$.genres[0].slug").value("drama"));
        assertThat(vectorStore.movieCentroid(id, embeddings.modelId())).isPresent();

        Map<String, Object> update = movieBody("The Singing Sea (Director's Cut)");
        update.put("featured", true);
        mvc.perform(put("/api/admin/movies/" + id).header(HttpHeaders.AUTHORIZATION, bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(update)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.featured").value(true));

        mvc.perform(delete("/api/admin/movies/" + id).header(HttpHeaders.AUTHORIZATION, bearer(admin)))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/movies/" + id)).andExpect(status().isNotFound());
        assertThat(vectorStore.movieCentroid(id, embeddings.modelId())).isEmpty();
    }

    @Test
    void movieValidationRejectsBadInput() throws Exception {
        String admin = newAdminToken();
        Map<String, Object> bad = movieBody("");
        bad.put("releaseYear", 1500);
        bad.put("videoUrl", "javascript:alert(1)");
        mvc.perform(post("/api/admin/movies").header(HttpHeaders.AUTHORIZATION, bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(bad)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.title").exists())
                .andExpect(jsonPath("$.fieldErrors.releaseYear").exists())
                .andExpect(jsonPath("$.fieldErrors.videoUrl").exists());
    }

    @Test
    void genreManagementPreventsDeletingGenresInUse() throws Exception {
        String admin = newAdminToken();
        String created = mvc.perform(post("/api/admin/genres").header(HttpHeaders.AUTHORIZATION, bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Documentary\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug").value("documentary"))
                .andReturn().getResponse().getContentAsString();
        long id = read(created).get("id").asLong();
        mvc.perform(post("/api/admin/genres").header(HttpHeaders.AUTHORIZATION, bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"documentary\"}"))
                .andExpect(status().isConflict());
        mvc.perform(delete("/api/admin/genres/" + id).header(HttpHeaders.AUTHORIZATION, bearer(admin)))
                .andExpect(status().isNoContent());

        long drama = genres.findBySlug("drama").orElseThrow().getId();
        mvc.perform(delete("/api/admin/genres/" + drama).header(HttpHeaders.AUTHORIZATION, bearer(admin)))
                .andExpect(status().isConflict());
    }

    @Test
    void uploadAcceptsRealImagesAndRejectsSpoofedTypes() throws Exception {
        String admin = newAdminToken();
        byte[] png = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0};
        mvc.perform(multipart("/api/admin/uploads")
                        .file(new MockMultipartFile("file", "poster.png", "image/png", png))
                        .header(HttpHeaders.AUTHORIZATION, bearer(admin)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.url").value(org.hamcrest.Matchers.matchesPattern("^/uploads/[0-9a-f-]+\\.png$")));

        byte[] html = "<html><script>alert(1)</script></html>".getBytes();
        mvc.perform(multipart("/api/admin/uploads")
                        .file(new MockMultipartFile("file", "evil.png", "image/png", html))
                        .header(HttpHeaders.AUTHORIZATION, bearer(admin)))
                .andExpect(status().isBadRequest());
    }
}
