package com.cinemora.ai.embedding;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Text preparation shared by indexing and querying: lower-casing, accent folding, phrase canonicalisation,
 * stop-word removal, light stemming and synonym mapping. Using the exact same pipeline on both sides is what
 * makes the local (offline) embedding meaningful.
 */
public final class TextNormalizer {

    private TextNormalizer() {}

    private static final Pattern NON_WORD = Pattern.compile("[^a-z0-9]+");

    /** Multi-word phrases rewritten before tokenisation. */
    private static final Map<String, String> PHRASES = Map.ofEntries(
            Map.entry("science-fiction", "scifi"),
            Map.entry("science fiction", "scifi"),
            Map.entry("sci-fi", "scifi"),
            Map.entry("sci fi", "scifi"),
            Map.entry("feel-good", "feelgood"),
            Map.entry("feel good", "feelgood"),
            Map.entry("action-packed", "action"),
            Map.entry("mind-bending", "mindbending"),
            Map.entry("mind bending", "mindbending"),
            Map.entry("coming-of-age", "coming of age"),
            Map.entry("post-apocalyptic", "postapocalyptic"),
            Map.entry("time travel", "timetravel"),
            Map.entry("time-travel", "timetravel"),
            Map.entry("outer space", "space"));

    private static final Map<String, String> SYNONYMS = Map.ofEntries(
            Map.entry("funny", "comedy"), Map.entry("comedic", "comedy"), Map.entry("hilarious", "comedy"),
            Map.entry("laugh", "comedy"), Map.entry("humor", "comedy"), Map.entry("humour", "comedy"),
            Map.entry("scary", "horror"), Map.entry("frightening", "horror"), Map.entry("terrifying", "horror"),
            Map.entry("romantic", "romance"),
            Map.entry("vengeance", "revenge"), Map.entry("avenge", "revenge"), Map.entry("retribution", "revenge"),
            Map.entry("woman", "female"), Map.entry("women", "female"), Map.entry("heroine", "female"),
            Map.entry("girl", "female"), Map.entry("kid", "family"), Map.entry("children", "family"),
            Map.entry("child", "family"), Map.entry("animated", "animation"), Map.entry("cartoon", "animation"),
            Map.entry("anime", "animation"), Map.entry("extraterrestrial", "alien"), Map.entry("thrilling", "thriller"),
            Map.entry("suspense", "suspenseful"), Map.entry("musical", "music"), Map.entry("uplift", "uplifting"),
            Map.entry("tearjerker", "emotional"), Map.entry("moving", "emotional"), Map.entry("touching", "emotional"),
            Map.entry("astronaut", "space"), Map.entry("planet", "space"), Map.entry("mafia", "gangster"),
            Map.entry("mob", "gangster"));

    static final Set<String> STOP_WORDS = Set.of(
            "a", "an", "the", "and", "or", "but", "of", "to", "in", "on", "at", "for", "from", "by", "with", "about",
            "as", "is", "are", "was", "were", "be", "been", "it", "its", "this", "that", "these", "those", "i", "me",
            "my", "we", "you", "your", "he", "she", "they", "them", "his", "her", "their", "who", "whom", "which",
            "what", "when", "where", "why", "how", "can", "could", "would", "should", "will", "shall", "do", "does",
            "did", "have", "has", "had", "not", "no", "so", "some", "any", "all", "more", "most", "very", "just",
            "also", "than", "then", "into", "over", "under", "up", "out", "one", "two", "three", "while", "until",
            "after", "before", "only", "own", "same", "too", "s", "t", "please", "movie", "movies", "film", "films",
            "watch", "watching", "recommend", "recommendation", "suggest", "suggestion", "find", "show", "shows",
            "something", "anything", "want", "looking", "look", "like", "similar", "good", "great", "best", "really",
            "give", "get", "tonight", "kind", "type", "sort", "lot", "let", "need", "minute", "minutes",
            "hour", "hours", "less", "long", "short", "runtime", "rated", "year", "years");

    /** Folds accents, lower-cases and canonicalises known phrases. */
    public static String prepare(String text) {
        if (text == null) return "";
        String s = Normalizer.normalize(text, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT);
        for (Map.Entry<String, String> e : PHRASES.entrySet()) {
            s = s.replace(e.getKey(), e.getValue());
        }
        return s;
    }

    /** Content tokens after stop-word removal, stemming and synonym mapping. */
    public static List<String> tokens(String text) {
        String prepared = prepare(text);
        List<String> out = new ArrayList<>();
        for (String raw : NON_WORD.split(prepared)) {
            if (raw.isEmpty() || STOP_WORDS.contains(raw)) continue;
            String mapped = SYNONYMS.getOrDefault(raw, raw);
            String stem = stem(mapped);
            if (stem.length() < 2 || STOP_WORDS.contains(stem)) continue;
            out.add(SYNONYMS.getOrDefault(stem, stem));
        }
        return out;
    }

    /** Deliberately light suffix stripping; consistency matters more than linguistic accuracy. */
    static String stem(String w) {
        if (w.length() <= 3 || w.chars().allMatch(Character::isDigit)) return w;
        if (w.endsWith("ies") && w.length() > 4) return w.substring(0, w.length() - 3) + "y";
        if (w.endsWith("ing") && w.length() > 5) return w.substring(0, w.length() - 3);
        if (w.endsWith("ed") && w.length() > 4) return w.substring(0, w.length() - 2);
        if (w.endsWith("es") && w.length() > 4 && (w.endsWith("ches") || w.endsWith("shes") || w.endsWith("xes"))) {
            return w.substring(0, w.length() - 2);
        }
        if (w.endsWith("s") && !w.endsWith("ss") && !w.endsWith("us") && !w.endsWith("is")) {
            return w.substring(0, w.length() - 1);
        }
        return w;
    }
}
