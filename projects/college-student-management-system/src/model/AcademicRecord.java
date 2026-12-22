package model;

import java.util.Objects;

/**
 * Represents a student's academic performance in a specific course and semester.
 * Demonstrates: Encapsulation, static calculation methods, domain logic separation.
 */
public class AcademicRecord {

    private String studentId;
    private String courseId;
    private int semester;
    private double marks;
    private String grade;
    private double gradePoint;

    public AcademicRecord() {
    }

    public AcademicRecord(String studentId, String courseId, int semester, double marks) {
        this.studentId = studentId;
        this.courseId = courseId;
        this.semester = semester;
        this.marks = marks;
        this.grade = calculateGrade(marks);
        this.gradePoint = calculateGradePoint(marks);
    }

    public AcademicRecord(String studentId, String courseId, int semester, double marks, String grade, double gradePoint) {
        this.studentId = studentId;
        this.courseId = courseId;
        this.semester = semester;
        this.marks = marks;
        this.grade = grade;
        this.gradePoint = gradePoint;
    }

    /**
     * Determines letter grade from numeric marks based on college standard rubric.
     */
    public static String calculateGrade(double marks) {
        if (marks >= 90.0) return "A+";
        if (marks >= 80.0) return "A";
        if (marks >= 70.0) return "B+";
        if (marks >= 60.0) return "B";
        if (marks >= 50.0) return "C";
        if (marks >= 40.0) return "D";
        return "F";
    }

    /**
     * Determines grade points (10-point scale) corresponding to marks.
     */
    public static double calculateGradePoint(double marks) {
        if (marks >= 90.0) return 10.0;
        if (marks >= 80.0) return 9.0;
        if (marks >= 70.0) return 8.0;
        if (marks >= 60.0) return 7.0;
        if (marks >= 50.0) return 6.0;
        if (marks >= 40.0) return 5.0;
        return 0.0;
    }

    public String getStudentId() {
        return studentId;
    }

    public void setStudentId(String studentId) {
        this.studentId = studentId;
    }

    public String getCourseId() {
        return courseId;
    }

    public void setCourseId(String courseId) {
        this.courseId = courseId;
    }

    public int getSemester() {
        return semester;
    }

    public void setSemester(int semester) {
        this.semester = semester;
    }

    public double getMarks() {
        return marks;
    }

    public void setMarks(double marks) {
        this.marks = marks;
        this.grade = calculateGrade(marks);
        this.gradePoint = calculateGradePoint(marks);
    }

    public String getGrade() {
        return grade;
    }

    public void setGrade(String grade) {
        this.grade = grade;
    }

    public double getGradePoint() {
        return gradePoint;
    }

    public void setGradePoint(double gradePoint) {
        this.gradePoint = gradePoint;
    }

    @Override
    public String toString() {
        return "Record [Student=" + studentId + ", Course=" + courseId +
                ", Sem=" + semester + ", Marks=" + marks +
                ", Grade=" + grade + ", GP=" + gradePoint + "]";
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof AcademicRecord that)) return false;
        return semester == that.semester &&
                Objects.equals(studentId, that.studentId) &&
                Objects.equals(courseId, that.courseId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(studentId, courseId, semester);
    }
}
