package exception;

/**
 * Base custom exception thrown when student data fails validation rules.
 * Demonstrates: Custom Checked Exceptions in Java.
 */
public class InvalidStudentDataException extends Exception {
    public InvalidStudentDataException(String message) {
        super(message);
    }

    public InvalidStudentDataException(String message, Throwable cause) {
        super(message, cause);
    }
}
