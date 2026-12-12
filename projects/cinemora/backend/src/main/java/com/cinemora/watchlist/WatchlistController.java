package com.cinemora.watchlist;

import com.cinemora.security.UserPrincipal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/watchlist")
public class WatchlistController {

    private final WatchlistService watchlistService;

    public WatchlistController(WatchlistService watchlistService) {
        this.watchlistService = watchlistService;
    }

    @GetMapping
    public List<WatchlistEntryDto> list(@AuthenticationPrincipal UserPrincipal principal) {
        return watchlistService.list(principal.id());
    }

    @GetMapping("/ids")
    public List<Long> ids(@AuthenticationPrincipal UserPrincipal principal) {
        return watchlistService.movieIds(principal.id());
    }

    @PostMapping("/{movieId}")
    public ResponseEntity<Void> add(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long movieId) {
        boolean created = watchlistService.add(principal.id(), movieId);
        return ResponseEntity.status(created ? HttpStatus.CREATED : HttpStatus.OK).build();
    }

    @DeleteMapping("/{movieId}")
    public ResponseEntity<Void> remove(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long movieId) {
        watchlistService.remove(principal.id(), movieId);
        return ResponseEntity.noContent().build();
    }
}
