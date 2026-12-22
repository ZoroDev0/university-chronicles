package manager;

import exception.StudentNotFoundException;
import model.AcademicRecord;
import model.Course;
import model.Department;
import model.Student;
import model.StudentActivity;
import util.DateUtil;

import java.util.ArrayList;
import java.util.List;

/**
 * Generates formatted text reports for students, departments, and academic performance.
 * Demonstrates: Text processing, statistics computation, report synthesis.
 */
public class ReportGenerator {

    private final StudentManager studentManager;
    private final CourseManager courseManager;
    private final AcademicManager academicManager;

    public ReportGenerator(StudentManager studentManager, CourseManager courseManager, AcademicManager academicManager) {
        this.studentManager = studentManager;
        this.courseManager = courseManager;
        this.academicManager = academicManager;
    }

    /**
     * Generates a comprehensive Student Dossier Report.
     */
    public String generateStudentReport(String studentId) throws StudentNotFoundException {
        Student student = studentManager.getStudentById(studentId);
        List<AcademicRecord> records = academicManager.getRecordsByStudent(studentId);

        StringBuilder sb = new StringBuilder();
        sb.append("========================================================================\n");
        sb.append("                 COLLEGE STUDENT MANAGEMENT SYSTEM                     \n");
        sb.append("                     INDIVIDUAL STUDENT REPORT                         \n");
        sb.append("========================================================================\n");
        sb.append(String.format("Generated On: %s\n\n", DateUtil.now()));

        sb.append("--- PERSONAL & ACADEMIC INFORMATION ---\n");
        sb.append(String.format("Student ID     : %s\n", student.getStudentId()));
        sb.append(String.format("Full Name      : %s\n", student.getName()));
        sb.append(String.format("Age / Gender   : %d / %s\n", student.getAge(), student.getGender()));
        sb.append(String.format("Email          : %s\n", student.getEmail()));
        sb.append(String.format("Phone          : %s\n", student.getPhone()));
        sb.append(String.format("Address        : %s\n", student.getAddress().isEmpty() ? "N/A" : student.getAddress()));
        sb.append(String.format("Department     : %s\n", student.getDepartment()));
        sb.append(String.format("Current Sem    : %d\n", student.getSemester()));
        sb.append(String.format("Cumulative GPA : %.2f / 10.0\n\n", student.getCgpa()));

        sb.append("--- ACADEMIC PERFORMANCE & COURSE GRADES ---\n");
        if (records.isEmpty()) {
            sb.append("No academic course records found for this student.\n\n");
        } else {
            sb.append(String.format("%-10s %-30s %-8s %-8s %-8s %-12s\n",
                    "Course ID", "Course Name", "Credits", "Marks", "Grade", "Grade Point"));
            sb.append("------------------------------------------------------------------------\n");
            for (AcademicRecord r : records) {
                Course c = courseManager.getCourseById(r.getCourseId());
                String cName = (c != null) ? c.getCourseName() : "Unknown Course";
                int credits = (c != null) ? c.getCredits() : 3;
                sb.append(String.format("%-10s %-30s %-8d %-8.1f %-8s %-12.1f\n",
                        r.getCourseId(),
                        cName.length() > 28 ? cName.substring(0, 25) + "..." : cName,
                        credits,
                        r.getMarks(),
                        r.getGrade(),
                        r.getGradePoint()));
            }
            sb.append("\n");
        }

        sb.append("--- STUDENT ACTIVITY & AUDIT TRAIL (LinkedList History) ---\n");
        List<StudentActivity> history = student.getActivityHistory();
        if (history == null || history.isEmpty()) {
            sb.append("No recorded activities.\n");
        } else {
            for (StudentActivity act : history) {
                sb.append(String.format("[%s] %-25s: %s\n",
                        act.getDateTime(), act.getActivityType(), act.getDescription()));
            }
        }
        sb.append("========================================================================\n");
        return sb.toString();
    }

    /**
     * Generates an institution-wide Department Performance Summary Report.
     */
    public String generateDepartmentReport() {
        StringBuilder sb = new StringBuilder();
        sb.append("========================================================================\n");
        sb.append("                 COLLEGE STUDENT MANAGEMENT SYSTEM                     \n");
        sb.append("                   DEPARTMENT-WISE SUMMARY REPORT                      \n");
        sb.append("========================================================================\n");
        sb.append(String.format("Generated On: %s\n\n", DateUtil.now()));

        sb.append(String.format("%-32s %-10s %-12s %-12s %-12s\n",
                "Department", "Students", "Avg CGPA", "Max CGPA", "Min CGPA"));
        sb.append("------------------------------------------------------------------------\n");

        List<Student> allStudents = studentManager.getAllStudents();

        for (String dept : Department.DEPARTMENT_NAMES) {
            List<Student> deptStudents = new ArrayList<>();
            for (Student s : allStudents) {
                if (s.getDepartment().equalsIgnoreCase(dept)) {
                    deptStudents.add(s);
                }
            }

            int count = deptStudents.size();
            if (count == 0) {
                sb.append(String.format("%-32s %-10d %-12s %-12s %-12s\n",
                        dept.length() > 30 ? dept.substring(0, 28) + ".." : dept,
                        0, "N/A", "N/A", "N/A"));
            } else {
                double sum = 0.0;
                double max = -1.0;
                double min = 11.0;
                for (Student s : deptStudents) {
                    sum += s.getCgpa();
                    if (s.getCgpa() > max) max = s.getCgpa();
                    if (s.getCgpa() < min) min = s.getCgpa();
                }
                double avg = sum / count;
                sb.append(String.format("%-32s %-10d %-12.2f %-12.2f %-12.2f\n",
                        dept.length() > 30 ? dept.substring(0, 28) + ".." : dept,
                        count, avg, max, min));
            }
        }
        sb.append("========================================================================\n");
        return sb.toString();
    }

    /**
     * Generates a complete master academic report.
     */
    public String generateAcademicReport() {
        StringBuilder sb = new StringBuilder();
        sb.append("========================================================================\n");
        sb.append("                 COLLEGE STUDENT MANAGEMENT SYSTEM                     \n");
        sb.append("                     MASTER ACADEMIC REPORT                            \n");
        sb.append("========================================================================\n");
        sb.append(String.format("Generated On: %s\n\n", DateUtil.now()));

        List<AcademicRecord> records = academicManager.getAllRecords();
        if (records.isEmpty()) {
            sb.append("No academic records currently available in the database.\n");
        } else {
            sb.append(String.format("%-12s %-20s %-10s %-8s %-8s %-8s %-10s\n",
                    "Student ID", "Student Name", "Course", "Sem", "Marks", "Grade", "Grade Pt"));
            sb.append("------------------------------------------------------------------------\n");
            for (AcademicRecord r : records) {
                String sName = "Unknown";
                try {
                    Student s = studentManager.getStudentById(r.getStudentId());
                    sName = s.getName();
                } catch (StudentNotFoundException ignored) {}

                sb.append(String.format("%-12s %-20s %-10s %-8d %-8.1f %-8s %-10.1f\n",
                        r.getStudentId(),
                        sName.length() > 18 ? sName.substring(0, 16) + ".." : sName,
                        r.getCourseId(),
                        r.getSemester(),
                        r.getMarks(),
                        r.getGrade(),
                        r.getGradePoint()));
            }
        }
        sb.append("========================================================================\n");
        return sb.toString();
    }
}
