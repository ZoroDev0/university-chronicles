package com.cinemora.ai;

import static org.assertj.core.api.Assertions.assertThat;

import com.cinemora.ai.chat.ChatServiceTestAccess;
import com.cinemora.ai.rag.QueryConstraints;
import com.cinemora.ai.rag.RetrievalService;
import com.cinemora.movie.Movie;
import java.lang.reflect.Field;
import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;

/** The LLM may hallucinate IDs or titles; only retrieved catalogue movies may come back as references. */
class GroundingTest {

    private static Movie movie(long id, String title) throws Exception {
        Movie m = new Movie();
        m.setTitle(title);
        m.setDescription("d");
        m.setRating(BigDecimal.ONE);
        Field f = Movie.class.getDeclaredField("id");
        f.setAccessible(true);
        f.set(m, id);
        return m;
    }

    private static RetrievalService.RetrievalResult result(Movie... movies) {
        QueryConstraints c = new QueryConstraints(null, null, null, null, false, null, null, List.of(), "q");
        return new RetrievalService.RetrievalResult("q", c, "test", false,
                java.util.Arrays.stream(movies).map(m -> new RetrievalService.RetrievedMovie(m, 0.5, null)).toList());
    }

    @Test
    void invalidCitationsAreDroppedAndMarkersRemoved() throws Exception {
        var r = result(movie(1, "John Wick"), movie(2, "Gladiator"));
        var grounded = ChatServiceTestAccess.ground(
                "Try John Wick [[movie:1]] or the made-up Revenge Story [[movie:999]]. Also Gladiator [[ movie : 2 ]].", r);
        assertThat(grounded.ids()).containsExactly(1L, 2L);
        assertThat(grounded.text()).doesNotContain("[[").contains("John Wick").contains("Gladiator.");
    }

    @Test
    void uncitedTitlesAreOnlyAcceptedIfRetrieved() throws Exception {
        var r = result(movie(1, "John Wick"));
        var grounded = ChatServiceTestAccess.ground("You might like John Wick, or The Raid.", r);
        assertThat(grounded.ids()).containsExactly(1L);
    }

    @Test
    void noRetrievedMoviesMeansNoReferences() {
        var grounded = ChatServiceTestAccess.ground("Watch Titanic [[movie:5]]!", result());
        assertThat(grounded.ids()).isEmpty();
    }
}
