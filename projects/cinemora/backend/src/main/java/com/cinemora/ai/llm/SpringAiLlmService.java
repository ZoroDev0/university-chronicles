package com.cinemora.ai.llm;

import java.util.ArrayList;
import java.util.List;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.messages.Message;
import org.springframework.ai.chat.messages.SystemMessage;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.prompt.Prompt;

/** Chat completion through Spring AI's {@link ChatModel} (OpenAI or an OpenAI-compatible provider). */
public class SpringAiLlmService implements LlmService {

    private final ChatModel chatModel;
    private final String modelName;

    public SpringAiLlmService(ChatModel chatModel, String modelName) {
        this.chatModel = chatModel;
        this.modelName = modelName;
    }

    @Override
    public boolean isAvailable() {
        return true;
    }

    @Override
    public String modelId() {
        return modelName;
    }

    @Override
    public String complete(String systemPrompt, List<Turn> history, String userMessage) {
        List<Message> messages = new ArrayList<>();
        messages.add(new SystemMessage(systemPrompt));
        for (Turn t : history) {
            messages.add("ASSISTANT".equals(t.role()) ? new AssistantMessage(t.content()) : new UserMessage(t.content()));
        }
        messages.add(new UserMessage(userMessage));
        ChatResponse response = chatModel.call(new Prompt(messages));
        if (response == null || response.getResult() == null || response.getResult().getOutput() == null) {
            throw new IllegalStateException("The language model returned an empty response");
        }
        String text = response.getResult().getOutput().getText();
        if (text == null || text.isBlank()) {
            throw new IllegalStateException("The language model returned an empty response");
        }
        return text.trim();
    }
}
