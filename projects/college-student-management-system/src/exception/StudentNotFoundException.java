package exception;

/**
 * Custom checked exception thrown when a requested student is not found in collections.
 * Demonstrates: Custom Exceptions, Exception hierarchy.
 */
public class StudentNotFoundException extends Exception {
    public StudentNotFoundException(String message) {
        super(message);
    }
}
