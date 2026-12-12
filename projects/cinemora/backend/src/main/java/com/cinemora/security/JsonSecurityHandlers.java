package com.cinemora.security;

import com.cinemora.common.ApiError;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.http.MediaType;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

/** Writes 401/403 responses in the same JSON shape as {@link com.cinemora.common.GlobalExceptionHandler}. */
@Component
public class JsonSecurityHandlers {

    private final ObjectMapper mapper;

    public JsonSecurityHandlers(ObjectMapper mapper) {
        this.mapper = mapper;
    }

    public AuthenticationEntryPoint entryPoint() {
        return (req, res, ex) -> write(req, res, 401, "Unauthorized", "Authentication is required");
    }

    public AccessDeniedHandler accessDenied() {
        return (req, res, ex) -> write(req, res, 403, "Forbidden", "You do not have permission to access this resource");
    }

    private void write(HttpServletRequest req, HttpServletResponse res, int status, String error, String message)
            throws IOException {
        res.setStatus(status);
        res.setContentType(MediaType.APPLICATION_JSON_VALUE);
        mapper.writeValue(res.getOutputStream(), ApiError.of(status, error, message, req.getRequestURI()));
    }
}
