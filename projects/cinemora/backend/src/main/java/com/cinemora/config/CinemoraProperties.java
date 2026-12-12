package com.cinemora.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/** Strongly-typed view of the {@code cinemora.*} configuration tree. */
@ConfigurationProperties(prefix = "cinemora")
public record CinemoraProperties(
        Security security,
        Cors cors,
        Uploads uploads,
        Streaming streaming,
        Demo demo,
        Ai ai) {

    public record Security(String jwtSecret, @DefaultValue("720") long jwtExpirationMinutes) {}

    public record Cors(@DefaultValue("http://localhost:4200") List<String> allowedOrigins) {}

    public record Uploads(@DefaultValue("./uploads") String dir, @DefaultValue("/uploads") String publicBasePath) {}

    public record Streaming(List<String> allowedHosts, @DefaultValue("240") long sessionTtlMinutes) {}

    public record Demo(boolean seedUsers, String adminEmail, String adminPassword, String userEmail, String userPassword) {}

    public record Ai(
            @DefaultValue("openai") String provider,
            String apiKey,
            @DefaultValue("https://api.openai.com") String baseUrl,
            @DefaultValue("/v1/chat/completions") String completionsPath,
            @DefaultValue("/v1/embeddings") String embeddingsPath,
            @DefaultValue("gpt-4o-mini") String chatModel,
            @DefaultValue("text-embedding-3-small") String embeddingModel,
            @DefaultValue("0.4") double temperature,
            @DefaultValue("6") int retrievalTopK,
            @DefaultValue("8") int historyMessages,
            @DefaultValue("true") boolean indexOnStartup,
            /** 0 = choose automatically from the embedding model. */
            @DefaultValue("0") double minRelevance) {

        public boolean remoteEnabled() {
            return "openai".equalsIgnoreCase(provider) && apiKey != null && !apiKey.isBlank();
        }
    }
}
