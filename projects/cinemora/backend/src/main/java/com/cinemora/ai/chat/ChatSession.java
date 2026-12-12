package com.cinemora.ai.chat;

import com.cinemora.common.Auditable;
import com.cinemora.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "chat_sessions")
public class ChatSession extends Auditable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 200)
    private String title;

    protected ChatSession() {}

    public ChatSession(User user, String title) {
        this.user = user;
        this.title = title;
    }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public String getTitle() { return title; }

    /** Bumps updated_at so the session sorts to the top of the list. */
    public void touch(String title) {
        this.title = title;
    }
}
