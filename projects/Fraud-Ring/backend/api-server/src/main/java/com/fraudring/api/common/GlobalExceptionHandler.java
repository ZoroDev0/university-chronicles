package com.fraudring.api.common;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import java.net.URI;
import java.util.List;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ApiExceptions.ResourceNotFoundException.class)
    public ResponseEntity<ProblemDetail> handleNotFound(ApiExceptions.ResourceNotFoundException ex, HttpServletRequest req) {
        return problem(HttpStatus.NOT_FOUND, "not-found", "Resource Not Found", ex.getMessage(), req, null);
    }

    @ExceptionHandler({ApiExceptions.BadRequestException.class, IllegalArgumentException.class})
    public ResponseEntity<ProblemDetail> handleBadRequest(RuntimeException ex, HttpServletRequest req) {
        return problem(HttpStatus.BAD_REQUEST, "bad-request", "Invalid Request", ex.getMessage(), req, null);
    }

    @ExceptionHandler(ApiExceptions.ConflictException.class)
    public ResponseEntity<ProblemDetail> handleConflict(ApiExceptions.ConflictException ex, HttpServletRequest req) {
        return problem(HttpStatus.CONFLICT, "conflict", "Resource Conflict", ex.getMessage(), req, null);
    }

    @ExceptionHandler(ApiExceptions.TooManyRequestsException.class)
    public ResponseEntity<ProblemDetail> handleTooMany(ApiExceptions.TooManyRequestsException ex, HttpServletRequest req) {
        return problem(HttpStatus.TOO_MANY_REQUESTS, "rate-limited", "Execution Queue Full", ex.getMessage(), req, null);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ProblemDetail> handleValidation(MethodArgumentNotValidException ex, HttpServletRequest req) {
        List<Map<String, String>> fieldErrors = ex.getBindingResult().getFieldErrors().stream()
                .map(fe -> Map.of(
                        "field", fe.getField(),
                        "message", fe.getDefaultMessage() != null ? fe.getDefaultMessage() : "invalid value"
                ))
                .toList();
        return problem(HttpStatus.BAD_REQUEST, "validation-failed", "Validation Failed",
                "One or more request fields failed validation.", req, fieldErrors);
    }

    @ExceptionHandler({ConstraintViolationException.class, MissingServletRequestParameterException.class,
            MethodArgumentTypeMismatchException.class, HttpMessageNotReadableException.class})
    public ResponseEntity<ProblemDetail> handleRequestBinding(Exception ex, HttpServletRequest req) {
        return problem(HttpStatus.BAD_REQUEST, "malformed-request", "Malformed Request", ex.getMessage(), req, null);
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ProblemDetail> handleMaxUpload(MaxUploadSizeExceededException ex, HttpServletRequest req) {
        return problem(HttpStatus.PAYLOAD_TOO_LARGE, "payload-too-large", "Payload Too Large",
                "Uploaded file exceeds maximum allowed size.", req, null);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ProblemDetail> handleDataIntegrity(DataIntegrityViolationException ex, HttpServletRequest req) {
        String causeMsg = ex.getMostSpecificCause() != null ? ex.getMostSpecificCause().getMessage() : ex.getMessage();
        log.warn("Data integrity violation on {}: {}", req.getRequestURI(), causeMsg);
        if (causeMsg != null && causeMsg.contains("active experiment")) {
            return problem(HttpStatus.CONFLICT, "dataset-locked", "Dataset Locked By Active Experiment",
                    "Dataset cannot be modified or deleted while an experiment is queued or running.", req, null);
        }
        return problem(HttpStatus.CONFLICT, "data-integrity-violation", "Data Integrity Violation",
                "Request violates a database uniqueness or integrity constraint.", req, null);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ProblemDetail> handleUnexpected(Exception ex, HttpServletRequest req) {
        log.error("Unhandled exception on {} {}", req.getMethod(), req.getRequestURI(), ex);
        return problem(HttpStatus.INTERNAL_SERVER_ERROR, "internal-error", "Internal Server Error",
                "An unexpected error occurred while processing the request.", req, null);
    }

    private ResponseEntity<ProblemDetail> problem(
            HttpStatus status,
            String slug,
            String title,
            String detail,
            HttpServletRequest req,
            List<Map<String, String>> fieldErrors
    ) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(status, detail);
        pd.setType(URI.create("https://fraud-ring.local/errors/" + slug));
        pd.setTitle(title);
        pd.setInstance(URI.create(req.getRequestURI()));
        pd.setProperty("requestId", RequestIdFilter.currentRequestId());
        if (fieldErrors != null && !fieldErrors.isEmpty()) {
            pd.setProperty("fieldErrors", fieldErrors);
        }
        return ResponseEntity.status(status).body(pd);
    }
}
