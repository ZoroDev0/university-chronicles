package util;

import exception.InvalidCGPAException;
import exception.InvalidStudentDataException;
import exception.InvalidStudentIdException;

import java.util.regex.Pattern;

/**
 * Utility class for rigorous input validation.
 * Demonstrates: Regular expressions, defensive programming, custom exception throwing.
 */
public final class ValidationUtil {

    // Regex patterns
    private static final Pattern STUDENT_ID_PATTERN =
            Pattern.compile("^[A-Za-z0-9_-]{3,15}$");

    private static final Pattern NAME_PATTERN =
            Pattern.compile("^[A-Za-z\\s.']{2,50}$");

    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");

    private static final Pattern PHONE_PATTERN =
            Pattern.compile("^[0-9]{10}$");

    private static final Pattern COURSE_ID_PATTERN =
            Pattern.compile("^[A-Za-z0-9_-]{3,12}$");

    private ValidationUtil() {}

    /**
     * Validates student ID format.
     */
    public static void validateStudentId(String studentId) throws InvalidStudentIdException {
        if (studentId == null || studentId.trim().isEmpty()) {
            throw new InvalidStudentIdException("Student ID cannot be empty.");
        }
        if (!STUDENT_ID_PATTERN.matcher(studentId.trim()).matches()) {
            throw new InvalidStudentIdException(
                    "Invalid Student ID format: '" + studentId + "'. Must be 3-15 alphanumeric characters (e.g., CSE2025001).");
        }
    }

    /**
     * Validates student full name.
     */
    public static void validateName(String name) throws InvalidStudentDataException {
        if (name == null || name.trim().isEmpty()) {
            throw new InvalidStudentDataException("Student Name cannot be empty.");
        }
        if (!NAME_PATTERN.matcher(name.trim()).matches()) {
            throw new InvalidStudentDataException(
                    "Invalid Name: '" + name + "'. Must be 2-50 characters containing only letters, spaces, or dots.");
        }
    }

    /**
     * Validates student age.
     */
    public static void validateAge(int age) throws InvalidStudentDataException {
        if (age < 16 || age > 60) {
            throw new InvalidStudentDataException(
                    "Invalid Age: " + age + ". Age must be between 16 and 60.");
        }
    }

    /**
     * Validates gender selection.
     */
    public static void validateGender(String gender) throws InvalidStudentDataException {
        if (gender == null || gender.trim().isEmpty()) {
            throw new InvalidStudentDataException("Gender cannot be empty.");
        }
    }

    /**
     * Validates CGPA range (0.0 to 10.0).
     */
    public static void validateCGPA(double cgpa) throws InvalidCGPAException {
        if (Double.isNaN(cgpa) || cgpa < 0.0 || cgpa > 10.0) {
            throw new InvalidCGPAException(
                    "Invalid CGPA: " + cgpa + ". CGPA must be between 0.00 and 10.00.");
        }
    }

    /**
     * Validates 10-digit phone number.
     */
    public static void validatePhone(String phone) throws InvalidStudentDataException {
        if (phone == null || phone.trim().isEmpty()) {
            throw new InvalidStudentDataException("Phone number cannot be empty.");
        }
        String clean = phone.trim().replaceAll("[\\s-]", "");
        if (!PHONE_PATTERN.matcher(clean).matches()) {
            throw new InvalidStudentDataException(
                    "Invalid Phone: '" + phone + "'. Must be a 10-digit mobile number.");
        }
    }

    /**
     * Validates email format.
     */
    public static void validateEmail(String email) throws InvalidStudentDataException {
        if (email == null || email.trim().isEmpty()) {
            throw new InvalidStudentDataException("Email address cannot be empty.");
        }
        if (!EMAIL_PATTERN.matcher(email.trim()).matches()) {
            throw new InvalidStudentDataException(
                    "Invalid Email: '" + email + "'. Please enter a valid email (e.g. name@college.edu).");
        }
    }

    /**
     * Validates semester range (1 to 8 for B.Tech).
     */
    public static void validateSemester(int semester) throws InvalidStudentDataException {
        if (semester < 1 || semester > 8) {
            throw new InvalidStudentDataException(
                    "Invalid Semester: " + semester + ". Semester must be between 1 and 8.");
        }
    }

    /**
     * Validates Department name.
     */
    public static void validateDepartment(String department) throws InvalidStudentDataException {
        if (department == null || department.trim().isEmpty() || department.equalsIgnoreCase("Select Department")) {
            throw new InvalidStudentDataException("Please select a valid Department.");
        }
    }

    /**
     * Validates Course ID.
     */
    public static void validateCourseId(String courseId) throws InvalidStudentDataException {
        if (courseId == null || courseId.trim().isEmpty()) {
            throw new InvalidStudentDataException("Course ID cannot be empty.");
        }
        if (!COURSE_ID_PATTERN.matcher(courseId.trim()).matches()) {
            throw new InvalidStudentDataException(
                    "Invalid Course ID: '" + courseId + "'. Must be 3-12 alphanumeric characters (e.g., CS301).");
        }
    }

    /**
     * Validates Marks (0 to 100).
     */
    public static void validateMarks(double marks) throws InvalidStudentDataException {
        if (Double.isNaN(marks) || marks < 0.0 || marks > 100.0) {
            throw new InvalidStudentDataException(
                    "Invalid Marks: " + marks + ". Marks must be between 0.0 and 100.0.");
        }
    }
}
