package util;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

/**
 * Utility class for date and time formatting.
 * Demonstrates: Static utility methods and modern java.time API.
 */
public final class DateUtil {

    private static final DateTimeFormatter DISPLAY_FORMATTER =
            DateTimeFormatter.ofPattern("dd-MM-yyyy HH:mm:ss");

    private static final DateTimeFormatter SHORT_FORMATTER =
            DateTimeFormatter.ofPattern("dd-MM-yyyy");

    // Private constructor prevents instantiation
    private DateUtil() {}

    /**
     * Returns the current timestamp formatted as dd-MM-yyyy HH:mm:ss.
     */
    public static String now() {
        return LocalDateTime.now().format(DISPLAY_FORMATTER);
    }

    /**
     * Formats a given LocalDateTime.
     */
    public static String format(LocalDateTime dateTime) {
        if (dateTime == null) {
            return "";
        }
        return dateTime.format(DISPLAY_FORMATTER);
    }

    /**
     * Formats date only (dd-MM-yyyy).
     */
    public static String formatDate(LocalDateTime dateTime) {
        if (dateTime == null) {
            return "";
        }
        return dateTime.format(SHORT_FORMATTER);
    }
}
