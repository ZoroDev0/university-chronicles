package com.cinemora.config;

import com.cinemora.admin.UploadService;
import java.util.Map;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Serves admin-uploaded artwork from the uploads directory at {@code /uploads/**}. */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final UploadService uploads;

    public WebConfig(UploadService uploads) {
        this.uploads = uploads;
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String location = uploads.root().toUri().toString();
        if (!location.endsWith("/")) {
            location += "/";
        }
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations(location)
                .setCacheControl(CacheControl.maxAge(java.time.Duration.ofDays(7)).cachePublic());
    }

    @RestController
    static class HealthController {
        @GetMapping("/api/health")
        Map<String, String> health() {
            return Map.of("status", "UP", "service", "cinemora-backend");
        }
    }
}
