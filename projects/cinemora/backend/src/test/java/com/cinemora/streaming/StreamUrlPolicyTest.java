package com.cinemora.streaming;

import static org.assertj.core.api.Assertions.assertThat;

import com.cinemora.config.CinemoraProperties;
import java.util.List;
import org.junit.jupiter.api.Test;

class StreamUrlPolicyTest {

    private final StreamUrlPolicy policy = new StreamUrlPolicy(new CinemoraProperties(null, null,
            new CinemoraProperties.Uploads("./uploads", "/uploads"),
            new CinemoraProperties.Streaming(List.of("test-streams.mux.dev", "googleapis.com"), 60),
            null, null));

    @Test
    void allowsHttpsOnAllowListedHostsAndSubdomains() {
        assertThat(policy.isAllowed("https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8")).isTrue();
        assertThat(policy.isAllowed("https://storage.googleapis.com/a/b.m3u8")).isTrue();
        assertThat(policy.isAllowed("/uploads/abc.mp4")).isTrue();
    }

    @Test
    void rejectsEverythingElse() {
        assertThat(policy.isAllowed("http://test-streams.mux.dev/x.m3u8")).isFalse(); // not TLS
        assertThat(policy.isAllowed("https://evil.example.com/x.m3u8")).isFalse();
        assertThat(policy.isAllowed("https://test-streams.mux.dev.evil.com/x.m3u8")).isFalse();
        assertThat(policy.isAllowed("https://user@test-streams.mux.dev/x.m3u8")).isFalse();
        assertThat(policy.isAllowed("javascript:alert(1)")).isFalse();
        assertThat(policy.isAllowed("/uploads/../etc/passwd")).isFalse();
        assertThat(policy.isAllowed(null)).isFalse();
    }

    @Test
    void detectsFormatFromPath() {
        assertThat(VideoAsset.detectFormat("https://x/y/master.m3u8?token=1")).isEqualTo(VideoAsset.Format.HLS);
        assertThat(VideoAsset.detectFormat("https://x/y/movie.mp4")).isEqualTo(VideoAsset.Format.MP4);
    }
}
