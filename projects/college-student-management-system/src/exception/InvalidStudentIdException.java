package exception;

/**
 * Custom checked exception thrown when a Student ID is empty or malformed.
 * Inherits from InvalidStudentDataException.
 */
public class InvalidStudentIdException extends InvalidStudentDataException {
    public InvalidStudentIdException(String message) {
        super(message);
    }
}
