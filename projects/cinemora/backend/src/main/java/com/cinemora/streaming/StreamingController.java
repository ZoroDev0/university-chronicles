package com.cinemora.streaming;

import com.cinemora.security.UserPrincipal;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/stream")
public class StreamingController {

    private final StreamingService streaming;

    public StreamingController(StreamingService streaming) {
        this.streaming = streaming;
    }

    @GetMapping("/movies/{movieId}")
    public PlaybackInfo movie(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long movieId) {
        return streaming.moviePlayback(principal.id(), movieId);
    }

    @GetMapping("/movies/{movieId}/trailer")
    public PlaybackInfo trailer(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long movieId) {
        return streaming.trailerPlayback(principal.id(), movieId);
    }

    @GetMapping("/episodes/{episodeId}")
    public PlaybackInfo episode(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long episodeId) {
        return streaming.episodePlayback(principal.id(), episodeId);
    }
}
