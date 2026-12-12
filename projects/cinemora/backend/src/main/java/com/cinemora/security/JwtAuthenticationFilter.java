package com.cinemora.security;

import com.cinemora.user.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Authenticates requests carrying {@code Authorization: Bearer <jwt>}. The user is re-loaded from the database on
 * every request so that disabling an account or changing a role takes effect immediately.
 */
@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    public static final String TOKEN_ATTRIBUTE = "cinemora.jwt";

    private final JwtService jwtService;
    private final TokenRevocationService revocation;
    private final UserRepository users;

    public JwtAuthenticationFilter(JwtService jwtService, TokenRevocationService revocation, UserRepository users) {
        this.jwtService = jwtService;
        this.revocation = revocation;
        this.users = users;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header != null && header.startsWith("Bearer ")
                && SecurityContextHolder.getContext().getAuthentication() == null) {
            String token = header.substring(7).trim();
            jwtService.parse(token)
                    .filter(parsed -> !revocation.isRevoked(parsed.jti()))
                    .flatMap(parsed -> users.findById(parsed.userId()).map(u -> {
                        request.setAttribute(TOKEN_ATTRIBUTE, parsed);
                        return UserPrincipal.from(u);
                    }))
                    .filter(UserPrincipal::isEnabled)
                    .ifPresent(principal -> {
                        var auth = new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());
                        auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                        SecurityContextHolder.getContext().setAuthentication(auth);
                    });
        }
        chain.doFilter(request, response);
    }
}
