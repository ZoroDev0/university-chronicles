package com.chopper.exception;

/** Domain exceptions translated to HTTP problems by {@link GlobalExceptionHandler}. */
public final class Exceptions {

    private Exceptions() {
    }

    /** ML service unreachable or timed out (HTTP 503). */
    public static class MlServiceUnavailableException extends RuntimeException {
        public MlServiceUnavailableException(String message, Throwable cause) {
            super(message, cause);
        }
    }

    /** ML service rejected the request as invalid (HTTP 400, detail passed through). */
    public static class MlValidationException extends RuntimeException {
        private final String mlDetail;

        public MlValidationException(String message, String mlDetail) {
            super(message);
            this.mlDetail = mlDetail;
        }

        public String getMlDetail() {
            return mlDetail;
        }
    }

    /** ML service returned 404 for a resource (HTTP 404). */
    public static class MlNotFoundException extends RuntimeException {
        public MlNotFoundException(String message) {
            super(message);
        }
    }

    /** ML service failed or returned something unexpected (HTTP 502). */
    public static class MlServiceException extends RuntimeException {
        public MlServiceException(String message) {
            super(message);
        }
    }

    /** Too many requests from one client (HTTP 429). */
    public static class RateLimitedException extends RuntimeException {
        public RateLimitedException(String message) {
            super(message);
        }
    }

    public static class NotFoundException extends RuntimeException {
        public NotFoundException(String message) {
            super(message);
        }
    }
}
