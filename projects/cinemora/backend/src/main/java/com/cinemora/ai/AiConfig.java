package com.cinemora.ai;

import com.cinemora.ai.embedding.EmbeddingService;
import com.cinemora.ai.embedding.LocalHashingEmbeddingService;
import com.cinemora.ai.embedding.SpringAiEmbeddingService;
import com.cinemora.ai.llm.DisabledLlmService;
import com.cinemora.ai.llm.LlmService;
import com.cinemora.ai.llm.SpringAiLlmService;
import com.cinemora.config.CinemoraProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.document.MetadataMode;
import org.springframework.ai.openai.OpenAiChatModel;
import org.springframework.ai.openai.OpenAiChatOptions;
import org.springframework.ai.openai.OpenAiEmbeddingModel;
import org.springframework.ai.openai.OpenAiEmbeddingOptions;
import org.springframework.ai.openai.api.OpenAiApi;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.retry.support.RetryTemplate;

/**
 * Wires the AI provider by hand (rather than via the Spring AI starter) so the application boots normally without
 * a key: with {@code AI_API_KEY} set it uses Spring AI's OpenAI client; otherwise it falls back to the local
 * lexical embedding and a disabled LLM, and the assistant runs in clearly labelled demo mode.
 */
@Configuration
public class AiConfig {

    private static final Logger log = LoggerFactory.getLogger(AiConfig.class);

    /** Builds the OpenAI-compatible HTTP client, or returns null when no key is configured. */
    static OpenAiApi createApi(CinemoraProperties props) {
        CinemoraProperties.Ai ai = props.ai();
        if (!ai.remoteEnabled()) {
            return null;
        }
        return OpenAiApi.builder()
                .baseUrl(ai.baseUrl())
                .apiKey(ai.apiKey())
                .completionsPath(ai.completionsPath())
                .embeddingsPath(ai.embeddingsPath())
                .build();
    }

    @Bean
    EmbeddingService embeddingService(CinemoraProperties props) {
        CinemoraProperties.Ai ai = props.ai();
        OpenAiApi client = createApi(props);
        if (client != null) {
            log.info("AI embeddings: Spring AI OpenAI-compatible model '{}' at {}", ai.embeddingModel(), ai.baseUrl());
            OpenAiEmbeddingModel model = new OpenAiEmbeddingModel(client, MetadataMode.EMBED,
                    OpenAiEmbeddingOptions.builder().model(ai.embeddingModel()).build(), shortRetry());
            double minRelevance = ai.minRelevance() > 0
                    ? ai.minRelevance() : SpringAiEmbeddingService.defaultMinRelevance(ai.embeddingModel());
            log.info("AI retrieval: minimum relevance {}", minRelevance);
            return new SpringAiEmbeddingService(model, ai.embeddingModel(), minRelevance);
        }
        log.warn("AI embeddings: no AI_API_KEY configured, using the offline lexical embedding ({}). "
                + "The assistant will run in DEMO mode.", LocalHashingEmbeddingService.MODEL_ID);
        return new LocalHashingEmbeddingService();
    }

    @Bean
    LlmService llmService(CinemoraProperties props) {
        CinemoraProperties.Ai ai = props.ai();
        OpenAiApi client = createApi(props);
        if (client == null) {
            return new DisabledLlmService();
        }
        log.info("AI chat: Spring AI OpenAI-compatible model '{}'", ai.chatModel());
        OpenAiChatModel chatModel = OpenAiChatModel.builder()
                .openAiApi(client)
                .defaultOptions(OpenAiChatOptions.builder()
                        .model(ai.chatModel())
                        .temperature(ai.temperature())
                        .maxTokens(2048) // headroom for "thinking" models such as Gemini
                        .build())
                .retryTemplate(shortRetry())
                .build();
        return new SpringAiLlmService(chatModel, ai.chatModel());
    }

    /** Fail fast so a broken key or network issue falls back to demo mode instead of hanging the request. */
    private static RetryTemplate shortRetry() {
        return RetryTemplate.builder().maxAttempts(2).fixedBackoff(400).build();
    }
}
