package com.cinemora.recommendation;

import com.cinemora.security.UserPrincipal;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/recommendations")
public class RecommendationController {

    private final RecommendationService recommendations;

    public RecommendationController(RecommendationService recommendations) {
        this.recommendations = recommendations;
    }

    @GetMapping
    public RecommendationService.PersonalPicks forMe(@AuthenticationPrincipal UserPrincipal principal,
                                                     @RequestParam(defaultValue = "20") int limit) {
        return recommendations.forUser(principal.id(), Math.max(1, Math.min(limit, 40)));
    }
}
