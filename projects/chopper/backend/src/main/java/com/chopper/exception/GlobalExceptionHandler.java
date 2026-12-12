package com.chopper.exception;

import com.chopper.exception.Exceptions.MlNotFoundException;
import com.chopper.exception.Exceptions.MlServiceException;
import com.chopper.exception.Exceptions.MlServiceUnavailableException;
import com.chopper.exception.Exceptions.MlValidationException;
import com.chopper.exception.Exceptions.NotFoundException;
import com.chopper.exception.Exceptions.RateLimitedException;
import jakarta.validation.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.net.URI;
import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private static ProblemDetail problem(HttpStatus status, String title, String detail) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(status, detail);
        pd.setTitle(title);
        pd.setType(URI.create("https://chopper.local/problems/" + title.toLowerCase().replace(' ', '-')));
        return pd;
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ProblemDetail invalidBody(MethodArgumentNotValidException ex) {
        Map<String, String> errors = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors().forEach(fe -> errors.put(fe.getField(), fe.getDefaultMessage()));
        ProblemDetail pd = problem(HttpStatus.BAD_REQUEST, "Validation failed", "One or more fields are invalid.");
        pd.setProperty("errors", errors);
        return pd;
    }

    @ExceptionHandler({HandlerMethodValidationException.class, ConstraintViolationException.class})
    ProblemDetail invalidParams(Exception ex) {
        return problem(HttpStatus.BAD_REQUEST, "Validation failed", ex.getMessage());
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ProblemDetail unreadable(HttpMessageNotReadableException ex) {
        return problem(HttpStatus.BAD_REQUEST, "Malformed request", "Request body is missing or not valid JSON for this endpoint.");
    }

    @ExceptionHandler(MlValidationException.class)
    ProblemDetail mlValidation(MlValidationException ex) {
        ProblemDetail pd = problem(HttpStatus.BAD_REQUEST, "Rejected by ML service", ex.getMessage());
        pd.setProperty("mlDetail", ex.getMlDetail());
        return pd;
    }

    @ExceptionHandler({MlNotFoundException.class, NotFoundException.class})
    ProblemDetail notFound(RuntimeException ex) {
        return problem(HttpStatus.NOT_FOUND, "Not found", ex.getMessage());
    }

    @ExceptionHandler(NoResourceFoundException.class)
    ProblemDetail noResource(NoResourceFoundException ex) {
        return problem(HttpStatus.NOT_FOUND, "Not found", "No endpoint " + ex.getResourcePath());
    }

    @ExceptionHandler(RateLimitedException.class)
    ProblemDetail rateLimited(RateLimitedException ex) {
        return problem(HttpStatus.TOO_MANY_REQUESTS, "Too many requests", ex.getMessage());
    }

    @ExceptionHandler(MlServiceUnavailableException.class)
    ProblemDetail unavailable(MlServiceUnavailableException ex) {
        log.warn("ML service unavailable: {}", ex.getMessage());
        return problem(HttpStatus.SERVICE_UNAVAILABLE, "ML service unavailable",
                "The machine-learning service is currently unreachable. Please retry later.");
    }

    @ExceptionHandler(MlServiceException.class)
    ProblemDetail badGateway(MlServiceException ex) {
        log.error("ML service error: {}", ex.getMessage());
        return problem(HttpStatus.BAD_GATEWAY, "ML service error", ex.getMessage());
    }

    @ExceptionHandler(Exception.class)
    ProblemDetail unexpected(Exception ex) {
        log.error("Unexpected error", ex);
        return problem(HttpStatus.INTERNAL_SERVER_ERROR, "Internal error", "An unexpected error occurred.");
    }
}
