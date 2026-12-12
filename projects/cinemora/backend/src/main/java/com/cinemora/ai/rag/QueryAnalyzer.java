package com.cinemora.ai.rag;

import com.cinemora.ai.embedding.TextNormalizer;
import com.cinemora.genre.Genre;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

/**
 * Extracts structured constraints (runtime, era, audience, reference title, genres) from a user request so that
 * they are enforced exactly, rather than hoping vector similarity respects them.
 */
@Component
public class QueryAnalyzer {

    public record TitleRef(Long id, String title) {}

    private static final Map<String, Integer> NUMBER_WORDS = Map.of(
            "one", 1, "an", 1, "a", 1, "two", 2, "three", 3, "four", 4);

    private static final String UNDER = "(?:under|less than|shorter than|below|within|at most|no more than|max(?:imum)?|up to)";
    private static final String OVER = "(?:over|more than|longer than|at least|above)";

    private static final Pattern HOUR_AND_HALF = Pattern.compile(UNDER + "\\s+(?:an|one|1)\\s+hour\\s+and\\s+a\\s+half");
    private static final Pattern HOURS_UNDER = Pattern.compile(UNDER + "\\s+(\\d+(?:\\.\\d+)?|one|two|three|four|an|a)\\s*(?:hours?|hrs?|h)\\b");
    private static final Pattern MINUTES_UNDER = Pattern.compile(UNDER + "\\s+(\\d{2,3})\\s*(?:minutes?|mins?|m)\\b");
    private static final Pattern HOURS_OVER = Pattern.compile(OVER + "\\s+(\\d+(?:\\.\\d+)?|one|two|three|four|an|a)\\s*(?:hours?|hrs?|h)\\b");
    private static final Pattern MINUTES_OVER = Pattern.compile(OVER + "\\s+(\\d{2,3})\\s*(?:minutes?|mins?|m)\\b");
    private static final Pattern DECADE = Pattern.compile("\\b(?:(19|20)(\\d)0s|(\\d)0s)\\b");
    private static final Pattern AFTER_YEAR = Pattern.compile("\\b(?:after|since|newer than|from)\\s+((?:19|20)\\d{2})\\b");
    private static final Pattern BEFORE_YEAR = Pattern.compile("\\b(?:before|older than|prior to)\\s+((?:19|20)\\d{2})\\b");
    private static final Pattern FAMILY = Pattern.compile("\\b(kids?|children|family[- ]friendly|for my (?:son|daughter|child)|all ages)\\b");
    private static final Pattern SIMILAR = Pattern.compile("\\b(?:similar to|like|such as|same vibe as|in the style of|reminds? me of|as good as)\\s+(.+)$");

    public QueryConstraints analyze(String query, List<TitleRef> titles, List<Genre> genres) {
        String q = query.toLowerCase(Locale.ROOT).trim();
        Integer maxRuntime = null, minRuntime = null, minYear = null, maxYear = null;
        String semantic = q;

        Matcher m;
        if ((m = HOUR_AND_HALF.matcher(q)).find()) {
            maxRuntime = 90;
            semantic = semantic.replace(m.group(), " ");
        } else if ((m = HOURS_UNDER.matcher(q)).find()) {
            maxRuntime = (int) Math.round(hours(m.group(1)) * 60);
            semantic = semantic.replace(m.group(), " ");
        } else if ((m = MINUTES_UNDER.matcher(q)).find()) {
            maxRuntime = Integer.parseInt(m.group(1));
            semantic = semantic.replace(m.group(), " ");
        }
        if ((m = HOURS_OVER.matcher(q)).find()) {
            minRuntime = (int) Math.round(hours(m.group(1)) * 60);
            semantic = semantic.replace(m.group(), " ");
        } else if ((m = MINUTES_OVER.matcher(q)).find()) {
            minRuntime = Integer.parseInt(m.group(1));
            semantic = semantic.replace(m.group(), " ");
        }

        if ((m = DECADE.matcher(q)).find()) {
            int start;
            if (m.group(1) != null) {
                start = Integer.parseInt(m.group(1) + m.group(2) + "0");
            } else {
                int d = Integer.parseInt(m.group(3));
                start = d >= 3 ? 1900 + d * 10 : 2000 + d * 10;
            }
            minYear = start;
            maxYear = start + 9;
            semantic = semantic.replace(m.group(), " ");
        }
        if ((m = AFTER_YEAR.matcher(q)).find()) {
            minYear = Integer.parseInt(m.group(1));
            semantic = semantic.replace(m.group(), " ");
        }
        if ((m = BEFORE_YEAR.matcher(q)).find()) {
            maxYear = Integer.parseInt(m.group(1));
            semantic = semantic.replace(m.group(), " ");
        }
        boolean family = FAMILY.matcher(q).find();

        TitleRef ref = findReference(q, titles);
        if (ref != null) {
            semantic = semantic.replace(ref.title().toLowerCase(Locale.ROOT), " ");
        }

        List<Long> genreIds = new ArrayList<>();
        List<String> tokens = TextNormalizer.tokens(q);
        for (Genre g : genres) {
            List<String> gTokens = TextNormalizer.tokens(g.getName());
            if (!gTokens.isEmpty() && tokens.containsAll(gTokens)) {
                genreIds.add(g.getId());
            }
        }

        return new QueryConstraints(maxRuntime, minRuntime, minYear, maxYear, family,
                ref == null ? null : ref.id(), ref == null ? null : ref.title(), genreIds,
                semantic.replaceAll("\\s+", " ").trim());
    }

    /**
     * Finds a catalogue title mentioned in the query. Titles that follow "similar to"/"like" may be any length;
     * otherwise only distinctive titles (5+ characters, whole-word match) count, to avoid matching e.g. "Up".
     */
    static TitleRef findReference(String q, List<TitleRef> titles) {
        List<TitleRef> byLength = new ArrayList<>(titles);
        byLength.sort(Comparator.comparingInt((TitleRef t) -> t.title().length()).reversed());
        Matcher sim = SIMILAR.matcher(q);
        if (sim.find()) {
            String tail = normaliseTitle(sim.group(1));
            for (TitleRef t : byLength) {
                String title = normaliseTitle(t.title());
                if (!title.isEmpty() && (tail.equals(title) || tail.startsWith(title + " "))) {
                    return t;
                }
            }
        }
        String normQ = " " + normaliseTitle(q) + " ";
        for (TitleRef t : byLength) {
            String title = normaliseTitle(t.title());
            if (title.length() >= 5 && normQ.contains(" " + title + " ")) {
                return t;
            }
        }
        return null;
    }

    static String normaliseTitle(String s) {
        return s.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", " ").trim();
    }

    private static double hours(String token) {
        Integer word = NUMBER_WORDS.get(token);
        return word != null ? word : Double.parseDouble(token);
    }
}
