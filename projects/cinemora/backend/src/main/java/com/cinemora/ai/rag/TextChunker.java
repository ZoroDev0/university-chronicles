package com.cinemora.ai.rag;

import java.util.ArrayList;
import java.util.List;

/**
 * Splits long text into overlapping, sentence-aligned chunks. Each chunk is prefixed with a short header
 * (the movie's title line) so it stays self-describing when retrieved in isolation ("contextual chunking").
 */
public final class TextChunker {

    private final int maxChars;
    private final int overlapChars;

    public TextChunker(int maxChars, int overlapChars) {
        if (overlapChars >= maxChars) throw new IllegalArgumentException("overlap must be smaller than chunk size");
        this.maxChars = maxChars;
        this.overlapChars = overlapChars;
    }

    public List<String> chunk(String header, String body) {
        List<String> out = new ArrayList<>();
        if (body == null || body.isBlank()) {
            return out;
        }
        String text = body.trim().replaceAll("\\s+", " ");
        if (text.length() <= maxChars) {
            out.add(header + "\n" + text);
            return out;
        }
        String[] sentences = text.split("(?<=[.!?])\\s+");
        StringBuilder current = new StringBuilder();
        for (String sentence : sentences) {
            if (current.length() > 0 && current.length() + sentence.length() + 1 > maxChars) {
                out.add(header + "\n" + current.toString().trim());
                String tail = current.length() > overlapChars
                        ? current.substring(current.length() - overlapChars) : current.toString();
                int space = tail.indexOf(' ');
                current = new StringBuilder(space >= 0 ? tail.substring(space + 1) : tail).append(' ');
            }
            // A single over-long sentence is hard-split so no chunk exceeds the budget by much.
            while (sentence.length() > maxChars) {
                out.add(header + "\n" + sentence.substring(0, maxChars));
                sentence = sentence.substring(maxChars - overlapChars);
            }
            current.append(sentence).append(' ');
        }
        if (!current.toString().isBlank()) {
            out.add(header + "\n" + current.toString().trim());
        }
        return out;
    }
}
