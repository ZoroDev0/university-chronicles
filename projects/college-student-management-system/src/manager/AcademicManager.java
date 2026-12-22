package manager;

import exception.InvalidStudentDataException;
import exception.StudentNotFoundException;
import model.AcademicRecord;
import model.Course;
import model.Student;
import util.ValidationUtil;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;

/**
 * Manages academic records, grades, and CGPA computation.
 * Demonstrates: ArrayList<AcademicRecord> and HashMap<String, List<AcademicRecord>>.
 */
public class AcademicManager {

    private final ArrayList<AcademicRecord> recordList;
    private final HashMap<String, List<AcademicRecord>> studentRecordsMap;
    private final StudentManager studentManager;
    private final CourseManager courseManager;

    public AcademicManager(StudentManager studentManager, CourseManager courseManager) {
        this.recordList = new ArrayList<>();
        this.studentRecordsMap = new HashMap<>();
        this.studentManager = studentManager;
        this.courseManager = courseManager;
    }

    /**
     * Adds an academic record and recalculates the student's CGPA.
     */
    public synchronized void addRecord(AcademicRecord record)
            throws StudentNotFoundException, InvalidStudentDataException {

        if (record == null) {
            throw new InvalidStudentDataException("Record cannot be null.");
        }

        String studentId = record.getStudentId().trim().toUpperCase();
        String courseId = record.getCourseId().trim().toUpperCase();
        record.setStudentId(studentId);
        record.setCourseId(courseId);

        // Verify Student exists (Demonstrates exception handling)
        if (!studentManager.exists(studentId)) {
            throw new StudentNotFoundException("Cannot add record: Student ID '" + studentId + "' does not exist.");
        }

        // Verify Course exists
        Course course = courseManager.getCourseById(courseId);
        if (course == null) {
            throw new InvalidStudentDataException("Cannot add record: Course ID '" + courseId + "' is not registered.");
        }

        ValidationUtil.validateSemester(record.getSemester());
        ValidationUtil.validateMarks(record.getMarks());

        // Check if a record already exists for this student, course, and semester
        for (AcademicRecord existing : recordList) {
            if (existing.getStudentId().equalsIgnoreCase(studentId) &&
                existing.getCourseId().equalsIgnoreCase(courseId) &&
                existing.getSemester() == record.getSemester()) {
                throw new InvalidStudentDataException(
                        "Record already exists for Student " + studentId + " in " + courseId + " (Sem " + record.getSemester() + "). Use Update instead.");
            }
        }

        // Auto compute grade and gradepoint
        record.setGrade(AcademicRecord.calculateGrade(record.getMarks()));
        record.setGradePoint(AcademicRecord.calculateGradePoint(record.getMarks()));

        // Add to collections
        recordList.add(record);
        studentRecordsMap.computeIfAbsent(studentId, k -> new ArrayList<>()).add(record);

        // Update Student's CGPA
        recalculateAndUpdateCGPA(studentId);

        // Log activity
        Student student = studentManager.getStudentById(studentId);
        student.addActivity("Course Enrolled & Graded",
                "Course: " + courseId + ", Marks: " + record.getMarks() + ", Grade: " + record.getGrade());
        studentManager.logGlobalActivity("Academic Record Added",
                "Recorded grade " + record.getGrade() + " for student " + studentId + " in " + courseId);
    }

    /**
     * Updates an existing academic record and refreshes the student's CGPA.
     */
    public synchronized void updateRecord(String studentId, String courseId, int semester, double newMarks)
            throws StudentNotFoundException, InvalidStudentDataException {

        ValidationUtil.validateMarks(newMarks);
        String sId = studentId.trim().toUpperCase();
        String cId = courseId.trim().toUpperCase();

        AcademicRecord target = null;
        for (AcademicRecord r : recordList) {
            if (r.getStudentId().equalsIgnoreCase(sId) &&
                r.getCourseId().equalsIgnoreCase(cId) &&
                r.getSemester() == semester) {
                target = r;
                break;
            }
        }

        if (target == null) {
            throw new InvalidStudentDataException("Record not found for Student " + sId + ", Course " + cId + ", Sem " + semester);
        }

        target.setMarks(newMarks);
        recalculateAndUpdateCGPA(sId);

        Student student = studentManager.getStudentById(sId);
        student.addActivity("Academic Record Updated",
                "Updated " + cId + " marks to " + newMarks + " (" + target.getGrade() + ")");
        studentManager.logGlobalActivity("Academic Record Updated",
                "Updated grade for " + sId + " in " + cId + " to " + target.getGrade());
    }

    /**
     * Deletes an academic record and updates the student's CGPA.
     */
    public synchronized boolean deleteRecord(String studentId, String courseId, int semester)
            throws StudentNotFoundException, InvalidStudentDataException {

        String sId = studentId.trim().toUpperCase();
        String cId = courseId.trim().toUpperCase();

        AcademicRecord target = null;
        for (AcademicRecord r : recordList) {
            if (r.getStudentId().equalsIgnoreCase(sId) &&
                r.getCourseId().equalsIgnoreCase(cId) &&
                r.getSemester() == semester) {
                target = r;
                break;
            }
        }

        if (target == null) {
            throw new InvalidStudentDataException("Record not found to delete.");
        }

        recordList.remove(target);
        List<AcademicRecord> studentList = studentRecordsMap.get(sId);
        if (studentList != null) {
            studentList.remove(target);
        }

        recalculateAndUpdateCGPA(sId);
        return true;
    }

    /**
     * Computes credit-weighted CGPA for a student and updates the student record.
     */
    public void recalculateAndUpdateCGPA(String studentId) {
        List<AcademicRecord> records = studentRecordsMap.get(studentId.toUpperCase());
        if (records == null || records.isEmpty()) {
            return;
        }

        double totalWeightedPoints = 0.0;
        int totalCredits = 0;

        for (AcademicRecord rec : records) {
            Course course = courseManager.getCourseById(rec.getCourseId());
            int credits = (course != null) ? course.getCredits() : 3;
            totalWeightedPoints += (rec.getGradePoint() * credits);
            totalCredits += credits;
        }

        if (totalCredits > 0) {
            double calculatedCGPA = totalWeightedPoints / totalCredits;
            // Round to 2 decimal places
            calculatedCGPA = Math.round(calculatedCGPA * 100.0) / 100.0;
            try {
                Student student = studentManager.getStudentById(studentId);
                student.setCgpa(calculatedCGPA);
            } catch (StudentNotFoundException ignored) {
            }
        }
    }

    public List<AcademicRecord> getRecordsByStudent(String studentId) {
        List<AcademicRecord> list = studentRecordsMap.get(studentId.trim().toUpperCase());
        return list != null ? new ArrayList<>(list) : new ArrayList<>();
    }

    public ArrayList<AcademicRecord> getAllRecords() {
        return new ArrayList<>(recordList);
    }

    public int getTotalRecords() {
        return recordList.size();
    }
}
