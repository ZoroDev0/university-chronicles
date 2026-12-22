package exception;

/**
 * Custom checked exception thrown when a CGPA value is outside [0.0, 10.0].
 * Inherits from InvalidStudentDataException (demonstrates Exception inheritance).
 */
public class InvalidCGPAException extends InvalidStudentDataException {
    public InvalidCGPAException(String message) {
        super(message);
    }
}
