package com.cinemora.streaming;

import com.cinemora.config.CinemoraProperties;
import java.net.URI;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/**
 * Decides whether a stored media URL may be handed to a player. A URL is not trusted merely because it is in
 * the database: it must be HTTPS on an allow-listed host, or a server-relative path to our own uploads.
 */
@Component
public class StreamUrlPolicy {

    private final Set<String> allowedHosts;
    private final String uploadsPrefix;

    public StreamUrlPolicy(CinemoraProperties props) {
        List<String> hosts = props.streaming() == null || props.streaming().allowedHosts() == null
                ? List.of() : props.streaming().allowedHosts();
        this.allowedHosts = hosts.stream().map(h -> h.trim().toLowerCase(Locale.ROOT))
                .filter(h -> !h.isEmpty()).collect(Collectors.toUnmodifiableSet());
        this.uploadsPrefix = props.uploads().publicBasePath().endsWith("/")
                ? props.uploads().publicBasePath() : props.uploads().publicBasePath() + "/";
    }

    public boolean isAllowed(String url) {
        if (url == null || url.isBlank()) {
            return false;
        }
        if (url.startsWith(uploadsPrefix) && !url.contains("..")) {
            return true;
        }
        try {
            URI uri = URI.create(url);
            if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null || uri.getUserInfo() != null) {
                return false;
            }
            String host = uri.getHost().toLowerCase(Locale.ROOT);
            return allowedHosts.stream().anyMatch(a -> host.equals(a) || host.endsWith("." + a));
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    public Set<String> allowedHosts() {
        return allowedHosts;
    }
}
