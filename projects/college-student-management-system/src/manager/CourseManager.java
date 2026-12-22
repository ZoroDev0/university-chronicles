package manager;

import exception.InvalidStudentDataException;
import model.Course;
import util.ValidationUtil;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;

/**
 * Manages courses offered by the institution.
 * Demonstrates: ArrayList<Course> and HashMap<String, Course> usage.
 */
public class CourseManager {

    private final ArrayList<Course> courseList;
    private final HashMap<String, Course> courseMap;

    public CourseManager() {
        this.courseList = new ArrayList<>();
        this.courseMap = new HashMap<>();
    }

    /**
     * Adds a new course.
     */
    public synchronized void addCourse(Course course) throws InvalidStudentDataException {
        if (course == null) {
            throw new InvalidStudentDataException("Course cannot be null.");
        }
        ValidationUtil.validateCourseId(course.getCourseId());
        if (course.getCourseName() == null || course.getCourseName().trim().isEmpty()) {
            throw new InvalidStudentDataException("Course name cannot be empty.");
        }
        if (course.getCredits() < 1 || course.getCredits() > 6) {
            throw new InvalidStudentDataException("Course credits must be between 1 and 6.");
        }
        ValidationUtil.validateSemester(course.getSemester());

        String id = course.getCourseId().trim().toUpperCase();
        course.setCourseId(id);

        if (courseMap.containsKey(id)) {
            throw new InvalidStudentDataException("Course ID '" + id + "' already exists.");
        }

        courseList.add(course);
        courseMap.put(id, course);
    }

    /**
     * Updates an existing course.
     */
    public synchronized void updateCourse(Course course) throws InvalidStudentDataException {
        if (course == null) {
            throw new InvalidStudentDataException("Course cannot be null.");
        }
        String id = course.getCourseId().trim().toUpperCase();
        if (!courseMap.containsKey(id)) {
            throw new InvalidStudentDataException("Course with ID '" + id + "' not found.");
        }
        if (course.getCredits() < 1 || course.getCredits() > 6) {
            throw new InvalidStudentDataException("Course credits must be between 1 and 6.");
        }

        Course existing = courseMap.get(id);
        existing.setCourseName(course.getCourseName().trim());
        existing.setCredits(course.getCredits());
        existing.setDepartment(course.getDepartment());
        existing.setSemester(course.getSemester());
    }

    /**
     * Deletes a course.
     */
    public synchronized boolean deleteCourse(String courseId) throws InvalidStudentDataException {
        if (courseId == null) {
            throw new InvalidStudentDataException("Course ID cannot be null.");
        }
        String id = courseId.trim().toUpperCase();
        if (!courseMap.containsKey(id)) {
            throw new InvalidStudentDataException("Course '" + id + "' does not exist.");
        }
        Course removed = courseMap.remove(id);
        courseList.remove(removed);
        return true;
    }

    public Course getCourseById(String courseId) {
        if (courseId == null) return null;
        return courseMap.get(courseId.trim().toUpperCase());
    }

    public ArrayList<Course> getAllCourses() {
        return new ArrayList<>(courseList);
    }

    public List<Course> searchCourses(String query) {
        List<Course> results = new ArrayList<>();
        if (query == null || query.trim().isEmpty()) {
            return results;
        }
        String q = query.trim().toLowerCase();
        for (Course c : courseList) {
            if (c.getCourseId().toLowerCase().contains(q) ||
                c.getCourseName().toLowerCase().contains(q) ||
                (c.getDepartment() != null && c.getDepartment().toLowerCase().contains(q))) {
                results.add(c);
            }
        }
        return results;
    }

    public int getTotalCourses() {
        return courseList.size();
    }
}
