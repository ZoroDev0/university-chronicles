package com.cinemora.ai.chat;

import com.cinemora.ai.rag.RetrievalService;
import java.util.List;

/** Exposes package-private grounding logic to tests in other packages. */
public final class ChatServiceTestAccess {

    public record Result(String text, List<Long> ids) {}

    private ChatServiceTestAccess() {}

    public static Result ground(String raw, RetrievalService.RetrievalResult r) {
        ChatService.Grounded g = ChatService.ground(raw, r);
        return new Result(g.text(), g.movieIds());
    }
}
