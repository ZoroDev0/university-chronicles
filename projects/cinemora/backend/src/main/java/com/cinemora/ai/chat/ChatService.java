package com.cinemora.ai.chat;

import com.cinemora.ai.embedding.EmbeddingService;
import com.cinemora.ai.embedding.TextNormalizer;
import com.cinemora.ai.llm.LlmService;
import com.cinemora.ai.rag.MovieIndexingService;
import com.cinemora.ai.rag.PromptBuilder;
import com.cinemora.ai.rag.RetrievalService;
import com.cinemora.ai.vector.VectorStore;
import com.cinemora.common.NotFoundException;
import com.cinemora.config.CinemoraProperties;
import com.cinemora.genre.Genre;
import com.cinemora.movie.Movie;
import com.cinemora.movie.MovieRepository;
import com.cinemora.movie.MovieSummaryDto;
import com.cinemora.profile.ProfileService;
import com.cinemora.user.UserRepository;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Orchestrates one assistant turn: retrieval → context construction → LLM (or labelled fallback) →
 * citation validation → persistence of the conversation.
 */
@Service
public class ChatService {

    private static final Logger log = LoggerFactory.getLogger(ChatService.class);
    private static final Pattern CITATION = Pattern.compile("\\[\\[\\s*movie\\s*:\\s*(\\d+)\\s*]]", Pattern.CASE_INSENSITIVE);

    static final String DEMO_BANNER = "Demo mode: no language model is configured, so this reply was assembled from "
            + "CINEMORA's local catalogue search, not written by an AI model.";
    static final String ERROR_BANNER = "The AI model could not be reached just now, so these are the closest "
            + "catalogue matches from semantic search instead.";

    private final ChatSessionRepository sessions;
    private final ChatMessageRepository messages;
    private final UserRepository users;
    private final MovieRepository movies;
    private final RetrievalService retrieval;
    private final PromptBuilder prompts;
    private final LlmService llm;
    private final EmbeddingService embeddings;
    private final VectorStore vectorStore;
    private final MovieIndexingService indexing;
    private final ProfileService profiles;
    private final CinemoraProperties.Ai config;

    public ChatService(ChatSessionRepository sessions, ChatMessageRepository messages, UserRepository users,
                       MovieRepository movies, RetrievalService retrieval, PromptBuilder prompts, LlmService llm,
                       EmbeddingService embeddings, VectorStore vectorStore, MovieIndexingService indexing,
                       ProfileService profiles, CinemoraProperties props) {
        this.sessions = sessions;
        this.messages = messages;
        this.users = users;
        this.movies = movies;
        this.retrieval = retrieval;
        this.prompts = prompts;
        this.llm = llm;
        this.embeddings = embeddings;
        this.vectorStore = vectorStore;
        this.indexing = indexing;
        this.profiles = profiles;
        this.config = props.ai();
    }

    @Transactional
    public ChatDtos.ChatResponse chat(Long userId, ChatDtos.ChatRequest request) {
        String text = request.message().trim();
        ChatSession session = request.sessionId() == null
                ? sessions.save(new ChatSession(users.getReferenceById(userId), titleFrom(text)))
                : sessions.findByIdAndUserId(request.sessionId(), userId)
                        .orElseThrow(() -> NotFoundException.of("Chat session", request.sessionId()));

        List<ChatMessage> recent = new ArrayList<>(messages.findBySessionIdOrderByCreatedAtDescIdDesc(
                session.getId(), PageRequest.of(0, Math.max(config.historyMessages(), 0))));
        java.util.Collections.reverse(recent);

        RetrievalService.RetrievalResult result = retrieval.retrieve(
                retrievalQuery(text, recent), config.retrievalTopK(), profiles.maturityOf(userId));

        ChatDtos.Mode mode;
        String reply;
        List<Long> refs;
        if (llm.isAvailable()) {
            try {
                List<LlmService.Turn> history = recent.stream()
                        .map(m -> new LlmService.Turn(m.getRole().name(), m.getContent())).toList();
                String raw = llm.complete(prompts.systemPrompt(result), history, text);
                Grounded grounded = ground(raw, result);
                reply = grounded.text();
                refs = grounded.movieIds();
                mode = ChatDtos.Mode.LLM;
            } catch (RuntimeException e) {
                log.warn("LLM call failed, using retrieval fallback: {}", e.getMessage());
                mode = ChatDtos.Mode.LLM_ERROR_FALLBACK;
                reply = fallbackText(ERROR_BANNER, text, result);
                refs = fallbackRefs(result);
            }
        } else {
            mode = ChatDtos.Mode.DEMO_FALLBACK;
            reply = fallbackText(DEMO_BANNER, text, result);
            refs = fallbackRefs(result);
        }

        ChatMessage userMsg = messages.save(new ChatMessage(session, ChatMessage.Role.USER, text, null, null));
        ChatMessage botMsg = messages.save(new ChatMessage(session, ChatMessage.Role.ASSISTANT, reply, mode.name(), refs));
        sessions.touch(session.getId(), Instant.now());

        ChatDtos.RetrievalTrace trace = new ChatDtos.RetrievalTrace(result.embeddingModel(), result.semanticModel(),
                llm.modelId(), result.constraints().describe(),
                result.movies().stream().map(r -> new ChatDtos.RetrievedCandidate(r.movie().getId(),
                        r.movie().getTitle(), Math.round(r.score() * 1000) / 1000.0)).toList());
        return new ChatDtos.ChatResponse(session.getId(), session.getTitle(), toDto(userMsg), toDto(botMsg), mode, trace);
    }

    @Transactional(readOnly = true)
    public List<ChatDtos.SessionDto> sessions(Long userId) {
        return sessions.findByUserIdOrderByUpdatedAtDesc(userId).stream().map(ChatDtos.SessionDto::from).toList();
    }

    @Transactional(readOnly = true)
    public List<ChatDtos.MessageDto> messages(Long userId, Long sessionId) {
        sessions.findByIdAndUserId(sessionId, userId).orElseThrow(() -> NotFoundException.of("Chat session", sessionId));
        List<ChatMessage> all = messages.findBySessionIdOrderByCreatedAtAscIdAsc(sessionId);
        Set<Long> ids = all.stream().flatMap(m -> m.getReferencedMovieIds().stream()).collect(Collectors.toSet());
        Map<Long, Movie> byId = movies.findByIdIn(ids).stream().collect(Collectors.toMap(Movie::getId, Function.identity()));
        return all.stream().map(m -> toDto(m, byId)).toList();
    }

    @Transactional
    public void deleteSession(Long userId, Long sessionId) {
        ChatSession s = sessions.findByIdAndUserId(sessionId, userId)
                .orElseThrow(() -> NotFoundException.of("Chat session", sessionId));
        sessions.delete(s);
    }

    public ChatDtos.AiStatus status() {
        String mode = llm.isAvailable() ? "LLM" : "DEMO_FALLBACK";
        return new ChatDtos.AiStatus(llm.isAvailable(), llm.modelId(), embeddings.modelId(), embeddings.isSemantic(),
                vectorStore.size(embeddings.modelId()), indexing.isReady(), mode);
    }

    // ---------------------------------------------------------------------------------------------------------

    record Grounded(String text, List<Long> movieIds) {}

    /**
     * Validates the model's citations against the retrieved set. Citations to movies that were not retrieved are
     * dropped (the model cannot smuggle in IDs), and the markers are removed from the displayed text.
     */
    static Grounded ground(String raw, RetrievalService.RetrievalResult result) {
        Set<Long> allowed = result.movies().stream().map(r -> r.movie().getId()).collect(Collectors.toSet());
        LinkedHashSet<Long> cited = new LinkedHashSet<>();
        Matcher m = CITATION.matcher(raw);
        while (m.find()) {
            long id = Long.parseLong(m.group(1));
            if (allowed.contains(id)) cited.add(id);
        }
        String clean = CITATION.matcher(raw).replaceAll("").replaceAll("[ \\t]+([,.;:!?])", "$1")
                .replaceAll("[ \\t]{2,}", " ").trim();
        if (cited.isEmpty()) {
            // Model named titles without markers: accept only titles that were actually retrieved.
            String lower = clean.toLowerCase(Locale.ROOT);
            for (RetrievalService.RetrievedMovie r : result.movies()) {
                if (lower.contains(r.movie().getTitle().toLowerCase(Locale.ROOT))) cited.add(r.movie().getId());
            }
        }
        return new Grounded(clean, List.copyOf(cited));
    }

    static String fallbackText(String banner, String query, RetrievalService.RetrievalResult result) {
        StringBuilder sb = new StringBuilder(banner).append("\n\n");
        List<String> constraints = result.constraints().describe();
        String suffix = constraints.isEmpty() ? "" : " (" + String.join(", ", constraints) + ")";
        if (result.isEmpty()) {
            sb.append("I couldn't find any movies in the CINEMORA catalogue that match \"").append(query).append('"')
                    .append(suffix).append(". Try describing a genre, mood, theme, actor, or a title you enjoyed.");
            return sb.toString();
        }
        sb.append("Closest catalogue matches").append(suffix).append(":\n");
        Set<String> qTokens = new HashSet<>(TextNormalizer.tokens(result.constraints().semanticQuery()));
        int i = 1;
        for (RetrievalService.RetrievedMovie r : result.movies().stream().limit(5).toList()) {
            Movie mv = r.movie();
            sb.append('\n').append(i++).append(". ").append(mv.getTitle()).append(" (").append(mv.getReleaseYear())
                    .append(" · ").append(mv.getDurationMinutes()).append(" min · ").append(mv.getContentRating())
                    .append(") — ").append(reason(mv, qTokens, result.constraints().referenceTitle()));
        }
        return sb.toString();
    }

    static String reason(Movie m, Set<String> queryTokens, String referenceTitle) {
        List<String> phrases = new ArrayList<>();
        m.getGenres().stream().map(Genre::getName).forEach(phrases::add);
        phrases.addAll(split(m.getThemes()));
        phrases.addAll(split(m.getMood()));
        List<String> matched = phrases.stream()
                .filter(p -> TextNormalizer.tokens(p).stream().anyMatch(queryTokens::contains))
                .distinct().limit(3).toList();
        if (!matched.isEmpty()) {
            return "matches " + String.join(", ", matched) + ".";
        }
        List<String> themes = split(m.getThemes()).stream().limit(2).toList();
        String about = themes.isEmpty() ? "" : " Themes: " + String.join(", ", themes) + ".";
        if (referenceTitle != null) {
            return "close to " + referenceTitle + " in genre, tone and themes." + about;
        }
        return m.getGenres().stream().map(Genre::getName).collect(Collectors.joining(", ")) + "." + about;
    }

    private static List<Long> fallbackRefs(RetrievalService.RetrievalResult result) {
        return result.movies().stream().limit(5).map(r -> r.movie().getId()).toList();
    }

    /** Short follow-ups ("something shorter?") are retrieved together with the previous request. */
    static String retrievalQuery(String text, List<ChatMessage> recent) {
        if (TextNormalizer.tokens(text).size() >= 2) return text;
        for (int i = recent.size() - 1; i >= 0; i--) {
            if (recent.get(i).getRole() == ChatMessage.Role.USER) {
                return recent.get(i).getContent() + " " + text;
            }
        }
        return text;
    }

    static String titleFrom(String text) {
        String t = text.replaceAll("\\s+", " ").trim();
        return t.length() > 60 ? t.substring(0, 57) + "..." : t;
    }

    private static List<String> split(String csv) {
        if (csv == null || csv.isBlank()) return List.of();
        return Arrays.stream(csv.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
    }

    private ChatDtos.MessageDto toDto(ChatMessage m) {
        Map<Long, Movie> byId = movies.findByIdIn(m.getReferencedMovieIds()).stream()
                .collect(Collectors.toMap(Movie::getId, Function.identity()));
        return toDto(m, byId);
    }

    private static ChatDtos.MessageDto toDto(ChatMessage m, Map<Long, Movie> byId) {
        List<MovieSummaryDto> refs = m.getReferencedMovieIds().stream()
                .map(byId::get).filter(java.util.Objects::nonNull).map(MovieSummaryDto::from).toList();
        return new ChatDtos.MessageDto(m.getId(), m.getRole().name(), m.getContent(), m.getMode(), refs, m.getCreatedAt());
    }
}
