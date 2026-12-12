package com.cinemora.security;

import com.cinemora.config.CinemoraProperties;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.Optional;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.springframework.stereotype.Service;

/** Issues and verifies HMAC-SHA signed access tokens. */
@Service
public class JwtService {

    public record ParsedToken(Long userId, String jti, Instant expiresAt) {}

    public record IssuedToken(String token, Instant expiresAt) {}

    private static final String ISSUER = "cinemora";

    private final SecretKey key;
    private final Duration ttl;

    public JwtService(CinemoraProperties props) {
        String secret = props.security() == null ? null : props.security().jwtSecret();
        if (secret == null || secret.isBlank()) {
            throw new IllegalStateException(
                    "JWT_SECRET is not configured. Provide a base64-encoded key of at least 32 bytes "
                            + "(e.g. `openssl rand -base64 64`).");
        }
        byte[] bytes = Decoders.BASE64.decode(secret);
        if (bytes.length < 32) {
            throw new IllegalStateException("JWT_SECRET must decode to at least 32 bytes (256 bits).");
        }
        this.key = Keys.hmacShaKeyFor(bytes);
        this.ttl = Duration.ofMinutes(props.security().jwtExpirationMinutes());
    }

    public IssuedToken issue(UserPrincipal user) {
        Instant now = Instant.now();
        Instant exp = now.plus(ttl);
        String token = Jwts.builder()
                .issuer(ISSUER)
                .subject(String.valueOf(user.id()))
                .id(UUID.randomUUID().toString())
                .claim("role", user.role().name())
                .issuedAt(Date.from(now))
                .expiration(Date.from(exp))
                .signWith(key)
                .compact();
        return new IssuedToken(token, exp);
    }

    /** Returns empty for any invalid, expired or tampered token. */
    public Optional<ParsedToken> parse(String token) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(key)
                    .requireIssuer(ISSUER)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
            return Optional.of(new ParsedToken(
                    Long.valueOf(claims.getSubject()), claims.getId(), claims.getExpiration().toInstant()));
        } catch (JwtException | IllegalArgumentException e) {
            return Optional.empty();
        }
    }
}
