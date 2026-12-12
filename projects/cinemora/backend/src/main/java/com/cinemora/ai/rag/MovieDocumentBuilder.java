package com.cinemora.ai.rag;

import com.cinemora.genre.Genre;
import com.cinemora.movie.Movie;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/**
 * Text preparation step of the RAG pipeline: turns a catalogue row into searchable passages.
 *
 * <ul>
 *   <li>Story chunk(s): title line + genres + synopsis (split by {@link TextChunker} when long).</li>
 *   <li>Profile chunk: themes, mood, people, language and runtime, so "feel"-style queries match.</li>
 * </ul>
 */
@Component
public class MovieDocumentBuilder {

    private final TextChunker chunker = new TextChunker(700, 120);

    public List<String> chunks(Movie m) {
        String header = header(m);
        List<String> chunks = new ArrayList<>(chunker.chunk(header + "\nGenres: " + genres(m) + ".", m.getDescription()));
        if (chunks.isEmpty()) {
            chunks.add(header + "\nGenres: " + genres(m) + ".");
        }
        StringBuilder profile = new StringBuilder(header).append('\n');
        appendField(profile, "Themes", m.getThemes());
        appendField(profile, "Mood", m.getMood());
        appendField(profile, "Genres", genres(m));
        appendField(profile, "Director", m.getDirector());
        appendField(profile, "Cast", m.getCastMembers());
        appendField(profile, "Language", m.getLanguage());
        profile.append("Runtime: ").append(m.getDurationMinutes()).append(" minutes (")
                .append(runtimeLabel(m.getDurationMinutes())).append("). ");
        profile.append("Rated ").append(m.getContentRating()).append('.');
        chunks.add(profile.toString().trim());
        return chunks;
    }

    /** Hash over every field that feeds the document; a change triggers re-embedding. */
    public String contentHash(Movie m) {
        String all = String.join("\u0001", chunks(m));
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(all.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    static String header(Movie m) {
        return m.getTitle() + " (" + m.getReleaseYear() + ")";
    }

    static String genres(Movie m) {
        return m.getGenres().stream().map(Genre::getName).collect(Collectors.joining(", "));
    }

    static String runtimeLabel(int minutes) {
        if (minutes <= 100) return "short, under two hours";
        if (minutes <= 120) return "under two hours";
        if (minutes <= 150) return "over two hours";
        return "long, epic length";
    }

    private static void appendField(StringBuilder sb, String label, String value) {
        if (value != null && !value.isBlank()) {
            sb.append(label).append(": ").append(value.trim()).append(". ");
        }
    }
}
