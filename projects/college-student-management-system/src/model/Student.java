package model;

import java.util.LinkedList;
import java.util.Objects;

/**
 * Represents a College Student entity.
 * Demonstrates:
 * - OOP Encapsulation (private fields, public getters/setters)
 * - Constructor Overloading
 * - LinkedList<StudentActivity> usage for recording historical events
 * - Comparable interface implementation for natural ordering (by studentId)
 */
public class Student implements Comparable<Student> {

    private String studentId;
    private String name;
    private int age;
    private String gender;
    private String email;
    private String phone;
    private String address;
    private String department;
    private int semester;
    private double cgpa;

    // Collections Requirement: LinkedList to maintain student's individual activity history
    private LinkedList<StudentActivity> activityHistory;

    // Default Constructor
    public Student() {
        this.activityHistory = new LinkedList<>();
    }

    // Parameterized Constructor
    public Student(String studentId, String name, int age, String gender,
                   String email, String phone, String address,
                   String department, int semester, double cgpa) {
        this.studentId = studentId;
        this.name = name;
        this.age = age;
        this.gender = gender;
        this.email = email;
        this.phone = phone;
        this.address = address;
        this.department = department;
        this.semester = semester;
        this.cgpa = cgpa;
        this.activityHistory = new LinkedList<>();
        // Record initial registration activity
        addActivity("Student Registered", "Enrolled into " + department + ", Semester " + semester);
    }

    /**
     * Appends an event to the student's personal activity history.
     */
    public void addActivity(String activityType, String description) {
        if (activityHistory == null) {
            activityHistory = new LinkedList<>();
        }
        activityHistory.add(new StudentActivity(activityType, description));
    }

    // Getters and Setters
    public String getStudentId() {
        return studentId;
    }

    public void setStudentId(String studentId) {
        this.studentId = studentId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public int getAge() {
        return age;
    }

    public void setAge(int age) {
        this.age = age;
    }

    public String getGender() {
        return gender;
    }

    public void setGender(String gender) {
        this.gender = gender;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getDepartment() {
        return department;
    }

    public void setDepartment(String department) {
        this.department = department;
    }

    public int getSemester() {
        return semester;
    }

    public void setSemester(int semester) {
        this.semester = semester;
    }

    public double getCgpa() {
        return cgpa;
    }

    public void setCgpa(double cgpa) {
        this.cgpa = cgpa;
    }

    public LinkedList<StudentActivity> getActivityHistory() {
        return activityHistory;
    }

    public void setActivityHistory(LinkedList<StudentActivity> activityHistory) {
        this.activityHistory = activityHistory;
    }

    @Override
    public int compareTo(Student other) {
        if (other == null) return 1;
        return this.studentId.compareToIgnoreCase(other.studentId);
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Student student)) return false;
        return Objects.equals(studentId, student.studentId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(studentId);
    }

    @Override
    public String toString() {
        return "Student{" +
                "ID='" + studentId + '\'' +
                ", Name='" + name + '\'' +
                ", Dept='" + department + '\'' +
                ", Sem=" + semester +
                ", CGPA=" + cgpa +
                '}';
    }
}
