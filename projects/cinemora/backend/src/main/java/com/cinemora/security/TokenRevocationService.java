package com.cinemora.security;

import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TokenRevocationService {

    private static final Logger log = LoggerFactory.getLogger(TokenRevocationService.class);

    private final RevokedTokenRepository repository;

    public TokenRevocationService(RevokedTokenRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public void revoke(String jti, Instant expiresAt) {
        if (!repository.existsById(jti)) {
            repository.save(new RevokedToken(jti, expiresAt));
        }
    }

    @Transactional(readOnly = true)
    public boolean isRevoked(String jti) {
        return jti != null && repository.existsById(jti);
    }

    // Avoid firing right at the 5-minute idle threshold so serverless containers can sleep.
    @Scheduled(fixedDelayString = "PT1H", initialDelayString = "PT1H")
    public void purge() {
        int removed = repository.purgeExpired(Instant.now());
        if (removed > 0) {
            log.info("Purged {} expired revoked tokens", removed);
        }
    }
}
