package com.cinemora.user;

import com.cinemora.profile.Profile;
import java.time.Instant;

public record UserDto(
        Long id,
        String email,
        Role role,
        String displayName,
        String avatarColor,
        String maturityLevel,
        Instant createdAt) {

    public static UserDto from(User user, Profile profile) {
        return new UserDto(
                user.getId(),
                user.getEmail(),
                user.getRole(),
                profile != null ? profile.getDisplayName() : user.getEmail(),
                profile != null ? profile.getAvatarColor() : "#E50914",
                profile != null ? profile.getMaturityLevel().name() : "ADULT",
                user.getCreatedAt());
    }
}
