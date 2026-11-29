package com.cinemora.genre;

import com.cinemora.common.ConflictException;
import com.cinemora.common.NotFoundException;
import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GenreService {

    private final GenreRepository genres;

    public GenreService(GenreRepository genres) {
        this.genres = genres;
    }

    @Transactional(readOnly = true)
    public List<GenreDto> list() {
        return genres.findAll(Sort.by("name")).stream().map(GenreDto::from).toList();
    }

    @Transactional(readOnly = true)
    public Genre require(Long id) {
        return genres.findById(id).orElseThrow(() -> NotFoundException.of("Genre", id));
    }

    @Transactional
    public GenreDto create(GenreRequest request) {
        String name = request.name().trim();
        String slug = slugify(name);
        if (genres.existsByNameIgnoreCase(name) || genres.existsBySlug(slug)) {
            throw new ConflictException("Genre '" + name + "' already exists");
        }
        return GenreDto.from(genres.save(new Genre(name, slug)));
    }

    @Transactional
    public GenreDto update(Long id, GenreRequest request) {
        Genre genre = require(id);
        String name = request.name().trim();
        String slug = slugify(name);
        genres.findBySlug(slug).filter(g -> !g.getId().equals(id)).ifPresent(g -> {
            throw new ConflictException("Genre '" + name + "' already exists");
        });
        genre.setName(name);
        genre.setSlug(slug);
        return GenreDto.from(genre);
    }

    @Transactional
    public void delete(Long id) {
        Genre genre = require(id);
        long used = genres.countMovies(id);
        if (used > 0) {
            throw new ConflictException("Genre is assigned to " + used + " movie(s); remove it from them first");
        }
        genres.delete(genre);
    }

    public static String slugify(String input) {
        String ascii = Normalizer.normalize(input, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        String slug = ascii.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
        return slug.isEmpty() ? "genre" : slug;
    }
}
