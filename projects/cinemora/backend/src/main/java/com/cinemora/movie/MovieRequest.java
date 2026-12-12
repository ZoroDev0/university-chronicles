package com.cinemora.movie;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.Set;

/** Admin create/update payload. URLs must be http(s) or a server-relative /uploads path. */
public record MovieRequest(
        @NotBlank @Size(max = 200) String title,
        @NotBlank @Size(max = 4000) String description,
        @NotNull @Min(1888) @Max(2100) Integer releaseYear,
        @NotNull @Min(1) @Max(1000) Integer durationMinutes,
        @NotNull @DecimalMin("0.0") @DecimalMax("10.0") BigDecimal rating,
        @Size(max = 500) @Pattern(regexp = URL, message = "must be an http(s) URL or /uploads path") String posterUrl,
        @Size(max = 500) @Pattern(regexp = URL, message = "must be an http(s) URL or /uploads path") String backdropUrl,
        @Size(max = 500) @Pattern(regexp = URL, message = "must be an http(s) URL or /uploads path") String trailerUrl,
        @Size(max = 500) @Pattern(regexp = URL, message = "must be an http(s) URL or /uploads path") String videoUrl,
        @NotBlank @Size(max = 40) String language,
        @NotBlank @Size(max = 10) String contentRating,
        @Size(max = 200) String director,
        @Size(max = 500) String castMembers,
        @Size(max = 500) String themes,
        @Size(max = 300) String mood,
        boolean featured,
        boolean trending,
        @Min(0) @Max(100) Integer popularity,
        Set<Long> genreIds) {

    static final String URL = "^$|^(https?://[^\\s]+|/uploads/[A-Za-z0-9._-]+)$";
}
