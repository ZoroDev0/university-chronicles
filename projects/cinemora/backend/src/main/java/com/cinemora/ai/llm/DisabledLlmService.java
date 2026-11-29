package com.cinemora.ai.llm;

import java.util.List;

/** Placeholder used when no provider key is configured; the chat service switches to labelled demo mode. */
public class DisabledLlmService implements LlmService {

    @Override
    public boolean isAvailable() {
        return false;
    }

    @Override
    public String modelId() {
        return "none";
    }

    @Override
    public String complete(String systemPrompt, List<Turn> history, String userMessage) {
        throw new IllegalStateException("No language model is configured");
    }
}
