package com.cinemora.rating;

import com.cinemora.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ratings")
public class RatingController {

    private final RatingService ratingService;

    public RatingController(RatingService ratingService) {
        this.ratingService = ratingService;
    }

    @GetMapping("/{movieId}")
    public RatingService.RatingSummary get(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long movieId) {
        return ratingService.summary(principal.id(), movieId);
    }

    @PutMapping("/{movieId}")
    public RatingService.RatingSummary rate(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long movieId,
                                            @Valid @RequestBody RatingService.RatingRequest request) {
        return ratingService.rate(principal.id(), movieId, request.score());
    }

    @DeleteMapping("/{movieId}")
    public ResponseEntity<Void> remove(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long movieId) {
        ratingService.remove(principal.id(), movieId);
        return ResponseEntity.noContent().build();
    }
}
