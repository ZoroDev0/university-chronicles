package exception;

/**
 * Custom checked exception thrown when an attempt is made to add a student
 * with an ID that already exists in the system.
 * Demonstrates: Uniqueness enforcement, Exception handling.
 */
public class DuplicateStudentException extends Exception {
    public DuplicateStudentException(String message) {
        super(message);
    }
}
