package com.cinemora.watchlist;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.cinemora.IntegrationTestSupport;
import com.cinemora.movie.MovieRepository;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

class WatchlistIntegrationTest extends IntegrationTestSupport {

    @Autowired MovieRepository movies;

    @Test
    void addListAndRemove() throws Exception {
        String token = newUserToken();
        List<Long> ids = movies.findAll().stream().limit(2).map(m -> m.getId()).toList();

        mvc.perform(post("/api/watchlist/" + ids.get(0)).header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isCreated());
        mvc.perform(post("/api/watchlist/" + ids.get(1)).header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isCreated());

        mvc.perform(get("/api/watchlist").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].movie.id").value(ids.get(1).intValue())); // newest first

        mvc.perform(delete("/api/watchlist/" + ids.get(0)).header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/watchlist/ids").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0]").value(ids.get(1).intValue()));
    }

    @Test
    void addingTwiceDoesNotCreateDuplicates() throws Exception {
        String token = newUserToken();
        Long id = movies.findAll().get(3).getId();
        mvc.perform(post("/api/watchlist/" + id).header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isCreated());
        mvc.perform(post("/api/watchlist/" + id).header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk());
        mvc.perform(get("/api/watchlist").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void watchlistsAreIsolatedPerUser() throws Exception {
        String alice = newUserToken();
        String bob = newUserToken();
        Long id = movies.findAll().get(5).getId();
        mvc.perform(post("/api/watchlist/" + id).header(HttpHeaders.AUTHORIZATION, bearer(alice)))
                .andExpect(status().isCreated());
        mvc.perform(get("/api/watchlist").header(HttpHeaders.AUTHORIZATION, bearer(bob)))
                .andExpect(jsonPath("$.length()").value(0));
        // Bob removing Alice's movie only affects Bob's (empty) list.
        mvc.perform(delete("/api/watchlist/" + id).header(HttpHeaders.AUTHORIZATION, bearer(bob)))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/watchlist").header(HttpHeaders.AUTHORIZATION, bearer(alice)))
                .andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void unknownMovieAndAnonymousAccessAreRejected() throws Exception {
        String token = newUserToken();
        mvc.perform(post("/api/watchlist/999999").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/watchlist")).andExpect(status().isUnauthorized());
    }

    @Test
    void progressDrivesContinueWatchingAndCompletion() throws Exception {
        String token = newUserToken();
        Long id = movies.findAll().get(1).getId();

        mvc.perform(get("/api/stream/movies/" + id).header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(jsonPath("$.resumePositionSeconds").value(0));

        String progress = json.writeValueAsString(Map.of("movieId", id, "positionSeconds", 600, "durationSeconds", 3000));
        mvc.perform(post("/api/history/progress").header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON).content(progress))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.percent").value(20))
                .andExpect(jsonPath("$.completed").value(false));

        mvc.perform(get("/api/history/continue-watching").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].positionSeconds").value(600));

        // Resume position is returned on the next playback session.
        mvc.perform(get("/api/stream/movies/" + id).header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(jsonPath("$.resumePositionSeconds").value(600));

        String done = json.writeValueAsString(Map.of("movieId", id, "positionSeconds", 2950, "durationSeconds", 3000));
        mvc.perform(post("/api/history/progress").header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON).content(done))
                .andExpect(jsonPath("$.completed").value(true));
        mvc.perform(get("/api/history/continue-watching").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(jsonPath("$.length()").value(0));

        mvc.perform(get("/api/history").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(jsonPath("$.content.length()").value(2))
                .andExpect(jsonPath("$.content[0].completed").value(true));
    }
}
