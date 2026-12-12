package com.cinemora.admin;

import com.cinemora.ai.rag.MovieIndexingService;
import com.cinemora.common.PageResponse;
import com.cinemora.genre.GenreDto;
import com.cinemora.genre.GenreRequest;
import com.cinemora.genre.GenreService;
import com.cinemora.movie.MovieRequest;
import com.cinemora.security.UserPrincipal;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * Admin API. Protected twice: the URL rule in SecurityConfig ({@code /api/admin/** → ROLE_ADMIN}) and the
 * method-level {@link PreAuthorize} below, so a routing mistake cannot expose it.
 */
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;
    private final MovieAdminService movieAdmin;
    private final GenreService genreService;
    private final UploadService uploads;
    private final MovieIndexingService indexing;

    public AdminController(AdminService adminService, MovieAdminService movieAdmin, GenreService genreService,
                           UploadService uploads, MovieIndexingService indexing) {
        this.adminService = adminService;
        this.movieAdmin = movieAdmin;
        this.genreService = genreService;
        this.uploads = uploads;
        this.indexing = indexing;
    }

    @GetMapping("/dashboard")
    public AdminDtos.Dashboard dashboard() {
        return adminService.dashboard();
    }

    // Movies --------------------------------------------------------------------------------------------------

    @GetMapping("/movies")
    public PageResponse<AdminDtos.AdminMovieDto> movies(@RequestParam(required = false) String q,
                                                        @RequestParam(defaultValue = "0") int page,
                                                        @RequestParam(defaultValue = "20") int size) {
        return movieAdmin.list(q, page, size);
    }

    @GetMapping("/movies/{id}")
    public AdminDtos.AdminMovieDto movie(@PathVariable Long id) {
        return movieAdmin.get(id);
    }

    @PostMapping("/movies")
    public ResponseEntity<AdminDtos.AdminMovieDto> create(@Valid @RequestBody MovieRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(movieAdmin.create(request));
    }

    @PutMapping("/movies/{id}")
    public AdminDtos.AdminMovieDto update(@PathVariable Long id, @Valid @RequestBody MovieRequest request) {
        return movieAdmin.update(id, request);
    }

    @DeleteMapping("/movies/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        movieAdmin.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/movies/{id}/featured")
    public AdminDtos.AdminMovieDto featured(@PathVariable Long id, @RequestBody AdminDtos.FeaturedRequest request) {
        return movieAdmin.setFeatured(id, request.featured());
    }

    @PostMapping("/movies/{id}/assets")
    public ResponseEntity<AdminDtos.VideoAssetDto> addAsset(@PathVariable Long id,
                                                            @Valid @RequestBody AdminDtos.VideoAssetRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(movieAdmin.addAsset(id, request));
    }

    @DeleteMapping("/movies/{id}/assets/{assetId}")
    public ResponseEntity<Void> removeAsset(@PathVariable Long id, @PathVariable Long assetId) {
        movieAdmin.removeAsset(id, assetId);
        return ResponseEntity.noContent().build();
    }

    // Genres --------------------------------------------------------------------------------------------------

    @GetMapping("/genres")
    public List<GenreDto> genres() {
        return genreService.list();
    }

    @PostMapping("/genres")
    public ResponseEntity<GenreDto> createGenre(@Valid @RequestBody GenreRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(genreService.create(request));
    }

    @PutMapping("/genres/{id}")
    public GenreDto updateGenre(@PathVariable Long id, @Valid @RequestBody GenreRequest request) {
        return genreService.update(id, request);
    }

    @DeleteMapping("/genres/{id}")
    public ResponseEntity<Void> deleteGenre(@PathVariable Long id) {
        genreService.delete(id);
        return ResponseEntity.noContent().build();
    }

    // Uploads, users, AI ----------------------------------------------------------------------------------------

    @PostMapping(value = "/uploads", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<AdminDtos.UploadResponse> upload(@RequestPart("file") MultipartFile file) {
        return ResponseEntity.status(HttpStatus.CREATED).body(uploads.storeImage(file));
    }

    @GetMapping("/users")
    public PageResponse<AdminDtos.AdminUserDto> users(@RequestParam(defaultValue = "0") int page,
                                                      @RequestParam(defaultValue = "20") int size) {
        return adminService.users(page, size);
    }

    @PatchMapping("/users/{id}/role")
    public AdminDtos.AdminUserDto role(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long id,
                                       @Valid @RequestBody AdminDtos.RoleRequest request) {
        return adminService.changeRole(principal.id(), id, request.role());
    }

    @PostMapping("/ai/reindex")
    public MovieIndexingService.IndexReport reindex(@RequestParam(defaultValue = "true") boolean force) {
        return indexing.reindexAll(force);
    }
}
