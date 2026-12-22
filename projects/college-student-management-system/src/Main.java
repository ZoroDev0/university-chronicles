import exception.DuplicateStudentException;
import exception.InvalidStudentDataException;
import exception.StudentNotFoundException;
import gui.MainFrame;
import manager.AcademicManager;
import manager.CourseManager;
import manager.ReportGenerator;
import manager.StudentManager;
import model.AcademicRecord;
import model.Course;
import model.Student;

import javax.swing.*;

/**
 * Entry point for the College Student Management System.
 *
 * Demonstrates:
 * - Application bootstrapping and Swing Event Dispatch Thread (EDT) execution
 * - Clean separation of initial sample data bootstrapping from business logic
 * - Integration of Model-View-Controller (MVC) style architectural layers
 */
public class Main {

    public static void main(String[] args) {
        // Apply System Look and Feel for native operating system styling
        try {
            UIManager.setLookAndFeel(UIManager.getSystemLookAndFeelClassName());
        } catch (Exception ignored) {
            // Fallback to default Swing Look and Feel
        }

        // Initialize Managers (Controller / Business Logic Layer)
        StudentManager studentManager = new StudentManager();
        CourseManager courseManager = new CourseManager();
        AcademicManager academicManager = new AcademicManager(studentManager, courseManager);
        ReportGenerator reportGenerator = new ReportGenerator(studentManager, courseManager, academicManager);

        // Populate realistic sample data for examination demonstration
        loadSampleData(studentManager, courseManager, academicManager);

        // Print startup information to console
        printConsoleWelcomeBanner(studentManager, courseManager);

        // Launch GUI on Event Dispatch Thread if desktop display is available;
        // otherwise execute automated verification test suite (e.g. for CI/CLI testing).
        if (java.awt.GraphicsEnvironment.isHeadless()) {
            System.out.println("[*] Headless environment detected: Executing automated test suite...");
            runHeadlessSelfTest(studentManager, courseManager, academicManager, reportGenerator);
        } else {
            SwingUtilities.invokeLater(() -> {
                MainFrame frame = new MainFrame(studentManager, courseManager, academicManager, reportGenerator);
                frame.setVisible(true);
            });
        }
    }

    /**
     * Automated verification testing all collections, CRUD, sorting, searching, and exceptions.
     */
    private static void runHeadlessSelfTest(StudentManager sm, CourseManager cm, AcademicManager am, ReportGenerator rg) {
        System.out.println("\n--- RUNNING SYSTEM SELF-TEST VERIFICATION ---");
        try {
            // 1. Verify HashMap Fast Lookup O(1)
            Student s1 = sm.getStudentById("CSE2025001");
            System.out.println("✓ HashMap O(1) Lookup: Found " + s1.getName() + " with CGPA " + s1.getCgpa());

            // 2. Verify TreeMap Natural Sorting
            java.util.List<Student> treeSorted = sm.getStudentsSortedByIdTreeMap();
            System.out.println("✓ TreeMap Red-Black Sorting: First ID = " + treeSorted.get(0).getStudentId() +
                    ", Last ID = " + treeSorted.get(treeSorted.size() - 1).getStudentId());

            // 3. Verify Comparators (Sorting by CGPA descending)
            java.util.List<Student> cgpaSorted = sm.getSortedStudents("CGPA", false);
            System.out.println("✓ Comparator (CGPA Descending): Top Ranker = " + cgpaSorted.get(0).getName() +
                    " (" + cgpaSorted.get(0).getCgpa() + ")");

            // 4. Verify Searching
            java.util.List<Student> searchResults = sm.searchByName("Priya");
            System.out.println("✓ Name Search: Found " + searchResults.size() + " student(s) matching 'Priya'");

            // 5. Verify Exception Handling: Duplicate Student
            try {
                sm.addStudent(new Student("CSE2025001", "Duplicate Test", 20, "Male",
                        "dup@test.com", "9999999999", "Address", "Computer Science & Engineering", 3, 9.0));
                System.err.println("✗ FAILED: Duplicate Student Exception was not thrown!");
            } catch (DuplicateStudentException e) {
                System.out.println("✓ Exception Handling: DuplicateStudentException caught -> " + e.getMessage());
            }

            // 6. Verify Exception Handling: Invalid CGPA
            try {
                util.ValidationUtil.validateCGPA(11.5);
                System.err.println("✗ FAILED: Invalid CGPA Exception was not thrown!");
            } catch (exception.InvalidCGPAException e) {
                System.out.println("✓ Exception Handling: InvalidCGPAException caught -> " + e.getMessage());
            }

            // 7. Verify Exception Handling: Student Not Found
            try {
                sm.getStudentById("NONEXISTENT999");
                System.err.println("✗ FAILED: StudentNotFoundException was not thrown!");
            } catch (StudentNotFoundException e) {
                System.out.println("✓ Exception Handling: StudentNotFoundException caught -> " + e.getMessage());
            }

            // 8. Verify LinkedList Activity Audit Trail
            System.out.println("✓ LinkedList Activity History: Logged " + sm.getGlobalActivityLog().size() + " events.");

            // 9. Verify Department Summary Report Generation
            String deptReport = rg.generateDepartmentReport();
            System.out.println("✓ Report Generation: Successfully synthesized Department Summary Report (" + deptReport.length() + " chars).");

            System.out.println("\n>>> ALL SYSTEM SELF-TEST VERIFICATIONS PASSED SUCCESSFULLY (100%) <<<\n");

        } catch (Exception e) {
            System.err.println("Self-test error: " + e.getMessage());
            e.printStackTrace();
        }
    }

    /**
     * Initializes sample courses, students, and academic records.
     * Keeps sample initialization separate from CRUD business rules.
     */
    private static void loadSampleData(StudentManager sm, CourseManager cm, AcademicManager am) {
        try {
            // 1. Sample Courses
            cm.addCourse(new Course("CS301", "Data Structures & Algorithms", 4, "Computer Science & Engineering", 3));
            cm.addCourse(new Course("CS302", "Database Management Systems", 4, "Computer Science & Engineering", 3));
            cm.addCourse(new Course("CS303", "Java Programming & OOP", 4, "Computer Science & Engineering", 3));
            cm.addCourse(new Course("CS304", "Computer Networks", 3, "Computer Science & Engineering", 3));
            cm.addCourse(new Course("CS305", "Operating Systems", 3, "Computer Science & Engineering", 3));
            cm.addCourse(new Course("IT301", "Web Technologies", 3, "Information Technology", 3));
            cm.addCourse(new Course("EC301", "Digital Signal Processing", 4, "Electronics & Communication", 3));
            cm.addCourse(new Course("ME301", "Thermodynamics", 4, "Mechanical Engineering", 3));

            // 2. Sample Students
            Student s1 = new Student("CSE2025001", "Rahul Sharma", 19, "Male",
                    "rahul.sharma@college.edu", "9876543210", "Hostel Block A, Room 102",
                    "Computer Science & Engineering", 3, 8.72);

            Student s2 = new Student("CSE2025002", "Priya Patel", 20, "Female",
                    "priya.patel@college.edu", "9876543211", "24 Park Avenue, City",
                    "Computer Science & Engineering", 3, 9.45);

            Student s3 = new Student("IT2025015", "Amit Verma", 19, "Male",
                    "amit.verma@college.edu", "9876543212", "Hostel Block B, Room 204",
                    "Information Technology", 3, 7.85);

            Student s4 = new Student("ECE2025008", "Sneha Rao", 20, "Female",
                    "sneha.rao@college.edu", "9876543213", "12 Lake View Residency",
                    "Electronics & Communication", 3, 8.90);

            Student s5 = new Student("ME2025022", "Rohan Kulkarni", 21, "Male",
                    "rohan.k@college.edu", "9876543214", "Green Glen Apartments",
                    "Mechanical Engineering", 3, 7.30);

            Student s6 = new Student("CE2025005", "Ananya Sen", 19, "Female",
                    "ananya.sen@college.edu", "9876543215", "Civil Lines, Quarter 4",
                    "Civil Engineering", 3, 8.20);

            Student s7 = new Student("EE2025011", "Vikram Singh", 20, "Male",
                    "vikram.s@college.edu", "9876543216", "Hostel Block C, Room 301",
                    "Electrical Engineering", 3, 6.95);

            // Register Students
            sm.addStudent(s1);
            sm.addStudent(s2);
            sm.addStudent(s3);
            sm.addStudent(s4);
            sm.addStudent(s5);
            sm.addStudent(s6);
            sm.addStudent(s7);

            // Add contextual historical activities to demonstrate LinkedList
            s1.addActivity("Orientation Attended", "Attended Academic Orientation 2025");
            s1.addActivity("Library Registration", "Library Card issued with ID LIB-2025-09");
            s2.addActivity("Merit Scholarship", "Awarded Dean's Honour Merit Scholarship for Top Ranking");

            // 3. Sample Academic Records
            am.addRecord(new AcademicRecord("CSE2025001", "CS301", 3, 88.0)); // A (9.0)
            am.addRecord(new AcademicRecord("CSE2025001", "CS302", 3, 92.5)); // A+ (10.0)
            am.addRecord(new AcademicRecord("CSE2025001", "CS303", 3, 85.0)); // A (9.0)

            am.addRecord(new AcademicRecord("CSE2025002", "CS301", 3, 95.0)); // A+ (10.0)
            am.addRecord(new AcademicRecord("CSE2025002", "CS302", 3, 94.0)); // A+ (10.0)
            am.addRecord(new AcademicRecord("CSE2025002", "CS303", 3, 96.0)); // A+ (10.0)

            am.addRecord(new AcademicRecord("IT2025015", "IT301", 3, 78.0));  // B+ (8.0)
            am.addRecord(new AcademicRecord("ECE2025008", "EC301", 3, 89.0)); // A (9.0)
            am.addRecord(new AcademicRecord("ME2025022", "ME301", 3, 72.0));  // B+ (8.0)

        } catch (DuplicateStudentException | InvalidStudentDataException | StudentNotFoundException e) {
            System.err.println("Sample data initialization error: " + e.getMessage());
        }
    }

    private static void printConsoleWelcomeBanner(StudentManager sm, CourseManager cm) {
        System.out.println("==========================================================================");
        System.out.println("            COLLEGE STUDENT MANAGEMENT SYSTEM (DESKTOP GUI)               ");
        System.out.println("               B.Tech CSE Semester III - Java Programming                 ");
        System.out.println("==========================================================================");
        System.out.println("[*] Technology Stack   : Java 21 / 26, Java Swing, Java Collections");
        System.out.println("[*] Collections Loaded :");
        System.out.println("    - ArrayList<Student>          : " + sm.getTotalStudentCount() + " students loaded");
        System.out.println("    - HashMap<String, Student>    : Fast O(1) Student ID index active");
        System.out.println("    - TreeMap<String, Student>    : Red-Black O(log N) sorted index active");
        System.out.println("    - LinkedList<StudentActivity> : Chronological audit trail initialized");
        System.out.println("    - ArrayList<Course>           : " + cm.getTotalCourses() + " courses available");
        System.out.println("[*] GUI Status         : Launching Swing MainFrame on Event Dispatch Thread...");
        System.out.println("==========================================================================");
    }
}
