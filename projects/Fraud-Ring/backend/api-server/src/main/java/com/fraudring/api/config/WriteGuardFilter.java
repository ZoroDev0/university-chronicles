package com.fraudring.api.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/**
 * Protects destructive dataset operations on a hosted demo.
 *
 * The API has no user accounts, so on a public deployment anyone could delete datasets,
 * rename them or fill the database with uploads. When protection is on, those requests
 * must carry an {@code X-Admin-Token} header that matches {@code FRAUDRING_ADMIN_TOKEN}.
 * Reading, exploring, algorithm runs and benchmarks stay open for visitors.
 *
 * Protection is on when {@code FRAUDRING_PROTECT_WRITES=true}, or automatically on Railway
 * (where {@code RAILWAY_ENVIRONMENT} is set) unless {@code FRAUDRING_PROTECT_WRITES=false}.
 * If protection is on and no token is configured, protected writes are refused outright.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class WriteGuardFilter extends OncePerRequestFilter {

    public static final String ADMIN_TOKEN_HEADER = "X-Admin-Token";
    private static final String DATASETS = "/api/v1/datasets";

    private final AppProperties props;

    public WriteGuardFilter(AppProperties props) {
        this.props = props;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (!isProtectionOn() || !isProtectedWrite(request)) {
            chain.doFilter(request, response);
            return;
        }
        String expected = props.getAdmin().getToken();
        String given = request.getHeader(ADMIN_TOKEN_HEADER);
        if (expected != null && !expected.isBlank() && given != null && constantTimeEquals(expected, given)) {
            chain.doFilter(request, response);
            return;
        }
        response.setStatus(HttpServletResponse.SC_FORBIDDEN);
        response.setContentType("application/problem+json");
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter().write("{\"type\":\"https://fraud-ring.local/errors/read-only-demo\","
                + "\"title\":\"Read-only Demo\",\"status\":403,"
                + "\"detail\":\"This public demo is read-only for dataset changes. Run Fraud-Ring locally to create, upload or delete datasets.\"}");
    }

    boolean isProtectionOn() {
        String flag = props.getAdmin().getProtectWrites();
        if (flag != null && !flag.isBlank()) {
            return Boolean.parseBoolean(flag.trim());
        }
        String railway = System.getenv("RAILWAY_ENVIRONMENT");
        return railway != null && !railway.isBlank();
    }

    static boolean isProtectedWrite(HttpServletRequest request) {
        String method = request.getMethod();
        String path = request.getRequestURI();
        String ctx = request.getContextPath();
        if (ctx != null && !ctx.isEmpty() && path.startsWith(ctx)) {
            path = path.substring(ctx.length());
        }
        if (!path.startsWith(DATASETS + "/")) {
            return false;
        }
        return switch (method) {
            case "DELETE", "PATCH", "PUT" -> true;
            case "POST" -> path.startsWith(DATASETS + "/generate") || path.startsWith(DATASETS + "/imports");
            default -> false;
        };
    }

    private static boolean constantTimeEquals(String a, String b) {
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }
}
