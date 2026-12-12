package com.cinemora.profile;

import com.cinemora.common.Auditable;
import com.cinemora.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "profiles")
public class Profile extends Auditable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "display_name", nullable = false, length = 60)
    private String displayName;

    @Column(name = "avatar_color", nullable = false, length = 16)
    private String avatarColor = "#E50914";

    @Enumerated(EnumType.STRING)
    @Column(name = "maturity_level", nullable = false, length = 10)
    private MaturityLevel maturityLevel = MaturityLevel.ADULT;

    @Column(name = "preferred_language", length = 40)
    private String preferredLanguage;

    protected Profile() {}

    public Profile(User user, String displayName) {
        this.user = user;
        this.displayName = displayName;
    }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public String getDisplayName() { return displayName; }
    public String getAvatarColor() { return avatarColor; }
    public MaturityLevel getMaturityLevel() { return maturityLevel; }
    public String getPreferredLanguage() { return preferredLanguage; }

    public void setDisplayName(String displayName) { this.displayName = displayName; }
    public void setAvatarColor(String avatarColor) { this.avatarColor = avatarColor; }
    public void setMaturityLevel(MaturityLevel maturityLevel) { this.maturityLevel = maturityLevel; }
    public void setPreferredLanguage(String preferredLanguage) { this.preferredLanguage = preferredLanguage; }
}
