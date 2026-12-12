package com.cinemora.streaming;

import java.time.Instant;
import java.util.List;

/** Everything a player needs to start an authorised playback session. */
public record PlaybackInfo(
        String sessionId,
        String kind,
        Long contentId,
        Long movieId,
        String title,
        String subtitle,
        String posterUrl,
        String backdropUrl,
        List<Source> sources,
        int resumePositionSeconds,
        int durationSeconds,
        boolean trackProgress,
        boolean demoMedia,
        String notice,
        Instant expiresAt) {

    public record Source(String url, VideoAsset.Format format, String label) {}
}
