package com.chopper.service;

import com.chopper.config.ChopperProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Syncs the catalog in a background thread after start-up, retrying while the ML service boots.
 * The backend stays available even if the ML service never comes up.
 */
@Component
public class CatalogSyncRunner {

    private static final Logger log = LoggerFactory.getLogger(CatalogSyncRunner.class);
    private final ModelCatalogService catalog;
    private final ChopperProperties props;

    public CatalogSyncRunner(ModelCatalogService catalog, ChopperProperties props) {
        this.catalog = catalog;
        this.props = props;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onReady() {
        if (!props.sync().onStartup()) {
            return;
        }
        Thread.ofVirtual().name("catalog-sync").start(() -> {
            for (int attempt = 1; attempt <= props.sync().maxAttempts(); attempt++) {
                try {
                    catalog.syncFromMlService();
                    return;
                } catch (RuntimeException e) {
                    log.warn("Catalog sync attempt {}/{} failed: {}", attempt, props.sync().maxAttempts(), e.getMessage());
                    try {
                        Thread.sleep(props.sync().retryDelay());
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        return;
                    }
                }
            }
            log.error("Catalog sync gave up; trigger POST /api/admin/sync once the ML service is available.");
        });
    }
}
