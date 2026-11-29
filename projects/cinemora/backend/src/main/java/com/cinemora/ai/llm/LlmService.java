package com.cinemora.ai.llm;

import java.util.List;

/** Large-language-model step of the pipeline. */
public interface LlmService {

    record Turn(String role, String content) {}

    boolean isAvailable();

    String modelId();

    /**
     * @param systemPrompt grounded instructions + retrieved context
     * @param history      earlier turns of the conversation (oldest first)
     * @param userMessage  the new user message
     */
    String complete(String systemPrompt, List<Turn> history, String userMessage);
}
