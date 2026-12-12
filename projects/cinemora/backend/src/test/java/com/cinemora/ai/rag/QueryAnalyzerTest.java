package com.cinemora.ai.rag;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

class QueryAnalyzerTest {

    private final QueryAnalyzer analyzer = new QueryAnalyzer();
    private final List<QueryAnalyzer.TitleRef> titles = List.of(
            new QueryAnalyzer.TitleRef(1L, "Interstellar"),
            new QueryAnalyzer.TitleRef(2L, "Up"),
            new QueryAnalyzer.TitleRef(3L, "Dune"),
            new QueryAnalyzer.TitleRef(4L, "Dune: Part Two"));

    @Test
    void parsesRuntimeLimits() {
        assertThat(analyzer.analyze("action movie under two hours", titles, List.of()).maxRuntime()).isEqualTo(120);
        assertThat(analyzer.analyze("something less than 95 minutes", titles, List.of()).maxRuntime()).isEqualTo(95);
        assertThat(analyzer.analyze("under an hour and a half", titles, List.of()).maxRuntime()).isEqualTo(90);
        assertThat(analyzer.analyze("an epic over 2.5 hours", titles, List.of()).minRuntime()).isEqualTo(150);
    }

    @Test
    void stripsConstraintPhrasesFromTheSemanticQuery() {
        QueryConstraints c = analyzer.analyze("action movie under two hours", titles, List.of());
        assertThat(c.semanticQuery()).isEqualTo("action movie");
    }

    @Test
    void parsesDecadesAndYears() {
        QueryConstraints c = analyzer.analyze("crime films from the 90s", titles, List.of());
        assertThat(c.minYear()).isEqualTo(1990);
        assertThat(c.maxYear()).isEqualTo(1999);
        assertThat(analyzer.analyze("sci-fi after 2015", titles, List.of()).minYear()).isEqualTo(2015);
    }

    @Test
    void detectsFamilyRequests() {
        assertThat(analyzer.analyze("a fun movie for kids", titles, List.of()).familyFriendly()).isTrue();
        assertThat(analyzer.analyze("a dark thriller", titles, List.of()).familyFriendly()).isFalse();
    }

    @Test
    void findsReferenceTitlesSafely() {
        assertThat(analyzer.analyze("something similar to Interstellar", titles, List.of()).referenceMovieId()).isEqualTo(1L);
        assertThat(analyzer.analyze("movies like Up", titles, List.of()).referenceMovieId()).isEqualTo(2L);
        // Short titles are not matched by accident...
        assertThat(analyzer.analyze("pick me up something funny", titles, List.of()).referenceMovieId()).isNull();
        // ...and the longest matching title wins.
        assertThat(analyzer.analyze("like Dune: Part Two please", titles, List.of()).referenceMovieId()).isEqualTo(4L);
    }
}
