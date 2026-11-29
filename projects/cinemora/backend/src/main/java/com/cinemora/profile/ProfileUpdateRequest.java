package com.cinemora.profile;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ProfileUpdateRequest(
        @NotBlank @Size(max = 60) String displayName,
        @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "must be a hex colour like #E50914") String avatarColor,
        MaturityLevel maturityLevel,
        @Size(max = 40) String preferredLanguage) {}
