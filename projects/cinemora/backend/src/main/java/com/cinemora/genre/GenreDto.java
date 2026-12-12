package com.cinemora.genre;

public record GenreDto(Long id, String name, String slug) {

    public static GenreDto from(Genre g) {
        return new GenreDto(g.getId(), g.getName(), g.getSlug());
    }
}
