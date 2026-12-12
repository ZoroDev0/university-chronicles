package com.cinemora.ai.chat;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;
import org.hibernate.annotations.CreationTimestamp;

@Entity
@Table(name = "chat_messages")
public class ChatMessage {

    public enum Role { USER, ASSISTANT }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "session_id", nullable = false)
    private ChatSession session;

    @jakarta.persistence.Enumerated(jakarta.persistence.EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @Column(length = 30)
    private String mode;

    @Column(name = "referenced_movie_ids", length = 500)
    private String referencedMovieIds;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected ChatMessage() {}

    public ChatMessage(ChatSession session, Role role, String content, String mode, List<Long> movieIds) {
        this.session = session;
        this.role = role;
        this.content = content;
        this.mode = mode;
        this.referencedMovieIds = movieIds == null || movieIds.isEmpty() ? null
                : movieIds.stream().map(String::valueOf).collect(Collectors.joining(","));
    }

    public Long getId() { return id; }
    public ChatSession getSession() { return session; }
    public Role getRole() { return role; }
    public String getContent() { return content; }
    public String getMode() { return mode; }
    public Instant getCreatedAt() { return createdAt; }

    public List<Long> getReferencedMovieIds() {
        if (referencedMovieIds == null || referencedMovieIds.isBlank()) return List.of();
        return Arrays.stream(referencedMovieIds.split(",")).map(String::trim).filter(s -> !s.isEmpty())
                .map(Long::valueOf).toList();
    }
}
