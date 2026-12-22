package manager;

import exception.DuplicateStudentException;
import exception.InvalidStudentDataException;
import exception.StudentNotFoundException;
import model.Student;
import model.StudentActivity;
import util.ValidationUtil;

import java.util.*;

/**
 * Manages all Student-related data structures and business operations.
 *
 * CRITICAL JAVA COLLECTIONS DEMONSTRATED:
 * 1. ArrayList<Student>: Main sequential collection allowing dynamic resizing and indexed access.
 * 2. LinkedList<StudentActivity>: Linked node-based list optimized for frequent insertions and historical logging.
 * 3. HashMap<String, Student>: Hash table implementation providing O(1) average-time lookups by Student ID.
 * 4. TreeMap<String, Student>: Red-Black tree NavigableMap providing guaranteed O(log N) operations
 *    and maintaining keys automatically in natural sorted order.
 */
public class StudentManager {

    // Main student collection (dynamic array)
    private final ArrayList<Student> studentList;

    // Fast lookup table by Student ID (Hash-based, O(1) average time)
    private final HashMap<String, Student> studentMap;

    // Naturally sorted map by Student ID (Red-Black Tree, O(log N))
    private final TreeMap<String, Student> studentTreeMap;

    // System-wide chronological activity log (Doubly-linked list, O(1) insertion)
    private final LinkedList<StudentActivity> globalActivityLog;

    public StudentManager() {
        this.studentList = new ArrayList<>();
        this.studentMap = new HashMap<>();
        this.studentTreeMap = new TreeMap<>();
        this.globalActivityLog = new LinkedList<>();
    }

    /**
     * Validates and registers a new student.
     * Synchronizes across ArrayList, HashMap, and TreeMap.
     */
    public synchronized void addStudent(Student student)
            throws DuplicateStudentException, InvalidStudentDataException {

        if (student == null) {
            throw new InvalidStudentDataException("Student object cannot be null.");
        }

        // Validate individual attributes
        ValidationUtil.validateStudentId(student.getStudentId());
        ValidationUtil.validateName(student.getName());
        ValidationUtil.validateAge(student.getAge());
        ValidationUtil.validateGender(student.getGender() != null ? student.getGender() : "Other");
        ValidationUtil.validateEmail(student.getEmail());
        ValidationUtil.validatePhone(student.getPhone());
        ValidationUtil.validateDepartment(student.getDepartment());
        ValidationUtil.validateSemester(student.getSemester());
        ValidationUtil.validateCGPA(student.getCgpa());

        String id = student.getStudentId().trim().toUpperCase();
        student.setStudentId(id);

        // Check for duplicates using HashMap lookup - O(1)
        if (studentMap.containsKey(id)) {
            throw new DuplicateStudentException("A student with ID '" + id + "' already exists in the system.");
        }

        // Synchronize across all collections
        studentList.add(student);
        studentMap.put(id, student);
        studentTreeMap.put(id, student);

        // Record in system activity log
        logGlobalActivity("Student Registered",
                "Registered " + student.getName() + " (" + id + ") in " + student.getDepartment());
    }

    /**
     * Updates an existing student's details.
     */
    public synchronized void updateStudent(Student updated)
            throws StudentNotFoundException, InvalidStudentDataException {

        if (updated == null) {
            throw new InvalidStudentDataException("Student data cannot be null.");
        }

        String id = updated.getStudentId().trim().toUpperCase();
        if (!studentMap.containsKey(id)) {
            throw new StudentNotFoundException("Student with ID '" + id + "' not found for update.");
        }

        ValidationUtil.validateName(updated.getName());
        ValidationUtil.validateAge(updated.getAge());
        ValidationUtil.validateEmail(updated.getEmail());
        ValidationUtil.validatePhone(updated.getPhone());
        ValidationUtil.validateDepartment(updated.getDepartment());
        ValidationUtil.validateSemester(updated.getSemester());
        ValidationUtil.validateCGPA(updated.getCgpa());

        Student existing = studentMap.get(id);
        existing.setName(updated.getName().trim());
        existing.setAge(updated.getAge());
        existing.setGender(updated.getGender());
        existing.setEmail(updated.getEmail().trim());
        existing.setPhone(updated.getPhone().trim());
        existing.setAddress(updated.getAddress() != null ? updated.getAddress().trim() : "");
        existing.setDepartment(updated.getDepartment());
        existing.setSemester(updated.getSemester());
        existing.setCgpa(updated.getCgpa());

        // Update TreeMap reference
        studentTreeMap.put(id, existing);

        // Log activity in both student's personal history and global log
        existing.addActivity("Student Updated", "Details updated by administrator.");
        logGlobalActivity("Student Information Updated", "Updated profile of " + existing.getName() + " (" + id + ")");
    }

    /**
     * Deletes a student from all collections.
     */
    public synchronized boolean deleteStudent(String studentId) throws StudentNotFoundException {
        if (studentId == null || studentId.trim().isEmpty()) {
            throw new StudentNotFoundException("Student ID cannot be empty.");
        }
        String id = studentId.trim().toUpperCase();

        if (!studentMap.containsKey(id)) {
            throw new StudentNotFoundException("Cannot delete: Student with ID '" + id + "' does not exist.");
        }

        Student removed = studentMap.remove(id);
        studentTreeMap.remove(id);
        studentList.remove(removed);

        logGlobalActivity("Student Deleted",
                "Removed student " + (removed != null ? removed.getName() : id) + " (" + id + ")");
        return true;
    }

    /**
     * Demonstrates O(1) fast lookup using HashMap.
     */
    public Student getStudentById(String studentId) throws StudentNotFoundException {
        if (studentId == null || studentId.trim().isEmpty()) {
            throw new StudentNotFoundException("Student ID cannot be empty.");
        }
        String id = studentId.trim().toUpperCase();
        Student student = studentMap.get(id);
        if (student == null) {
            throw new StudentNotFoundException("No student found with ID: " + id);
        }
        return student;
    }

    /**
     * Checks if a student ID exists using HashMap O(1) lookup.
     */
    public boolean exists(String studentId) {
        if (studentId == null) return false;
        return studentMap.containsKey(studentId.trim().toUpperCase());
    }

    /**
     * Returns a copy of the main student list.
     */
    public ArrayList<Student> getAllStudents() {
        return new ArrayList<>(studentList);
    }

    /**
     * Demonstrates TreeMap automatic sorted ordering by Student ID.
     */
    public List<Student> getStudentsSortedByIdTreeMap() {
        return new ArrayList<>(studentTreeMap.values());
    }

    // ==========================================
    // SEARCH OPERATIONS (Prompt Requirement #11)
    // ==========================================

    /**
     * Fast search by ID using HashMap lookup first, with partial fallback.
     */
    public List<Student> searchById(String query) {
        List<Student> results = new ArrayList<>();
        if (query == null || query.trim().isEmpty()) {
            return results;
        }
        String cleanQuery = query.trim().toUpperCase();

        // 1. Direct O(1) HashMap lookup demonstration
        if (studentMap.containsKey(cleanQuery)) {
            results.add(studentMap.get(cleanQuery));
            return results;
        }

        // 2. Fallback to partial substring search across ArrayList
        for (Student s : studentList) {
            if (s.getStudentId().toUpperCase().contains(cleanQuery)) {
                results.add(s);
            }
        }
        return results;
    }

    /**
     * Case-insensitive linear search by Name through ArrayList.
     */
    public List<Student> searchByName(String nameQuery) {
        List<Student> results = new ArrayList<>();
        if (nameQuery == null || nameQuery.trim().isEmpty()) {
            return results;
        }
        String lowerQuery = nameQuery.trim().toLowerCase();
        for (Student s : studentList) {
            if (s.getName() != null && s.getName().toLowerCase().contains(lowerQuery)) {
                results.add(s);
            }
        }
        return results;
    }

    /**
     * Case-insensitive search by Department through ArrayList.
     */
    public List<Student> searchByDepartment(String deptQuery) {
        List<Student> results = new ArrayList<>();
        if (deptQuery == null || deptQuery.trim().isEmpty()) {
            return results;
        }
        String lowerQuery = deptQuery.trim().toLowerCase();
        for (Student s : studentList) {
            if (s.getDepartment() != null && s.getDepartment().toLowerCase().contains(lowerQuery)) {
                results.add(s);
            }
        }
        return results;
    }

    // ==========================================
    // SORTING OPERATIONS (Prompt Requirement #12)
    // ==========================================

    /**
     * Sorts students using standard Java Comparators.
     *
     * @param criteria "ID", "Name", "CGPA", "Department"
     * @param ascending true for Ascending, false for Descending
     */
    public List<Student> getSortedStudents(String criteria, boolean ascending) {
        List<Student> list = new ArrayList<>(studentList);

        Comparator<Student> comparator;
        switch (criteria.toUpperCase()) {
            case "NAME":
                comparator = Comparator.comparing(Student::getName, String.CASE_INSENSITIVE_ORDER);
                break;
            case "CGPA":
                comparator = Comparator.comparingDouble(Student::getCgpa);
                break;
            case "DEPARTMENT":
                comparator = Comparator.comparing(Student::getDepartment, String.CASE_INSENSITIVE_ORDER);
                break;
            case "ID":
            default:
                comparator = Comparator.comparing(Student::getStudentId, String.CASE_INSENSITIVE_ORDER);
                break;
        }

        if (!ascending) {
            comparator = comparator.reversed();
        }

        list.sort(comparator);
        return list;
    }

    // ==========================================
    // ACTIVITY LOGGING (LinkedList Requirement)
    // ==========================================

    /**
     * Logs to the system-wide LinkedList<StudentActivity>.
     */
    public void logGlobalActivity(String type, String description) {
        globalActivityLog.addFirst(new StudentActivity(type, description));
    }

    public LinkedList<StudentActivity> getGlobalActivityLog() {
        return globalActivityLog;
    }

    public int getTotalStudentCount() {
        return studentList.size();
    }

    public double calculateOverallAverageCGPA() {
        if (studentList.isEmpty()) return 0.0;
        double sum = 0.0;
        for (Student s : studentList) {
            sum += s.getCgpa();
        }
        return Math.round((sum / studentList.size()) * 100.0) / 100.0;
    }
}
