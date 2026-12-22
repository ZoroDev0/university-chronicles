# PROJECT REPORT

## COLLEGE STUDENT MANAGEMENT SYSTEM (CSMS)
**Course:** B.Tech Computer Science & Engineering (CSE) — Semester III  
**Subject:** Java Programming Laboratory & Mini-Project  
**Technology Stack:** Core Java (JDK 21+), Java Collections Framework, Java Swing GUI  
**Date of Submission:** October 2026  

---

## CERTIFICATE OF ORIGINALITY & COMPLETION

This is to certify that the project entitled **"College Student Management System"** is a bonafide mini-project submitted for the course **Java Programming (Semester III, B.Tech CSE)**.

The project demonstrates proficiency in:
1. Object-Oriented Programming (OOP) Principles
2. Java Collections Framework (`ArrayList`, `LinkedList`, `HashMap`, `TreeMap`, `Comparator`)
3. Robust Custom Checked Exception Handling
4. Comprehensive Input Validation and Defensive Programming
5. Desktop GUI Development using standard Java Swing (`javax.swing`)

---

## 1. ABSTRACT & SYSTEM OVERVIEW

Academic administration requires managing multi-dimensional data: student profiles, course curricula, grade allocations, semester performance, and historical audit logs. Manual or unorganized systems are prone to human errors, lack referential integrity, and suffer from poor lookup and sorting efficiency.

The **College Student Management System (CSMS)** is a desktop application engineered entirely in pure **Standard Java**. The application does not rely on third-party frameworks or external databases. Instead, it utilizes the **Java Collections Framework** to store, index, and organize data in-memory:
- **`ArrayList<Student>`** serves as the primary sequential list bound to interactive Swing tables.
- **`HashMap<String, Student>`** provides average $O(1)$ fast lookup and uniqueness verification by Student ID.
- **`TreeMap<String, Student>`** maintains students in guaranteed lexicographical order of their ID using a self-balancing Red-Black binary search tree.
- **`LinkedList<StudentActivity>`** tracks historical events and administrative changes with $O(1)$ head/tail insertion.
- **`Comparator<Student>`** provides dynamic multi-attribute sorting across Name, Department, and CGPA.

The application includes an automated grading engine that computes semester GPA and cumulative credit-weighted CGPA:
$$\text{CGPA} = \frac{\sum (\text{GradePoint}_i \times \text{Credits}_i)}{\sum \text{Credits}_i}$$

---

## 2. SYSTEM ARCHITECTURE & DESIGN

The project is structured into a clean layered architecture:

```
+-------------------------------------------------------------+
|                      PRESENTATION LAYER                     |
|  MainFrame • DashboardPanel • StudentPanel • CoursePanel    |
|  AcademicPanel • SearchPanel • SortingPanel • ReportPanel   |
+-------------------------------------------------------------+
                              │
                              ▼
+-------------------------------------------------------------+
|                    BUSINESS LOGIC LAYER                     |
|  StudentManager • CourseManager • AcademicManager • Reports |
+-------------------------------------------------------------+
                              │
                              ▼
+-------------------------------------------------------------+
|                    DATA & MODEL LAYER                       |
|   Student • Course • AcademicRecord • StudentActivity       |
|    (In-Memory: ArrayList, HashMap, TreeMap, LinkedList)     |
+-------------------------------------------------------------+
                              │
                              ▼
+-------------------------------------------------------------+
|               CROSS-CUTTING UTILITIES & ERRORS              |
|        ValidationUtil • DateUtil • Custom Exceptions        |
+-------------------------------------------------------------+
```

### Entity-Relationship Architecture

```mermaid
erDiagram
    STUDENT ||--o{ ACADEMIC_RECORD : "earns"
    STUDENT ||--o{ STUDENT_ACTIVITY : "maintains history"
    COURSE ||--o{ ACADEMIC_RECORD : "evaluates"
    DEPARTMENT ||--o{ STUDENT : "enrolls"
    DEPARTMENT ||--o{ COURSE : "offers"

    STUDENT {
        string studentId PK
        string name
        int age
        string gender
        string email
        string phone
        string address
        string department
        int semester
        double cgpa
    }

    COURSE {
        string courseId PK
        string courseName
        int credits
        string department
        int semester
    }

    ACADEMIC_RECORD {
        string studentId FK
        string courseId FK
        int semester
        double marks
        string grade
        double gradePoint
    }

    STUDENT_ACTIVITY {
        string dateTime
        string activityType
        string description
    }
```

---

## 3. JAVA COLLECTIONS FRAMEWORK ANALYSIS

The project uses specific data structures to fulfill institutional requirements:

```mermaid
graph TD
    SM["StudentManager Coordinator"] --> AL["ArrayList&lt;Student&gt;<br/>Primary Resizable Storage<br/>• O(1) Indexed Read<br/>• Swing Table Data Binding"]
    SM --> HM["HashMap&lt;String, Student&gt;<br/>Hash Table Index<br/>• O(1) Average Lookup<br/>• Duplicate ID Validation"]
    SM --> TM["TreeMap&lt;String, Student&gt;<br/>Red-Black Tree Index<br/>• O(log N) Natural ID Sorting<br/>• Range Traversal"]
    SM --> LL["LinkedList&lt;StudentActivity&gt;<br/>Doubly-Linked List<br/>• O(1) Head/Tail Insertion<br/>• Audit Log & Event Stream"]
```

### Comparative Big-O Complexity Table

| Collection Type | Data Structure | Operation in Project | Time Complexity | Justification |
| :--- | :--- | :--- | :--- | :--- |
| **`ArrayList<Student>`** | Resizable Dynamic Array | Rendering all students in `JTable` | $O(1)$ random access | Contiguous memory allocation, fast iteration for table population. |
| **`HashMap<String, Student>`** | Hash Table (Buckets) | Checking ID collision on registration; instant search by ID | $O(1)$ average | Key hashing avoids scanning thousands of records linearly. |
| **`TreeMap<String, Student>`** | Self-Balancing Red-Black Tree | Fetching students sorted by ID | $O(\log N)$ insert / read | Retains sorted order of keys automatically without re-sorting. |
| **`LinkedList<StudentActivity>`** | Doubly-Linked List | Appending/prepending historical events | $O(1)$ prepend / append | Modifies node pointers directly; avoids array resizing or memory copies. |
| **`Comparator<Student>`** | TimSort (Dual-Pivot) | Multi-criteria sorting (Name, CGPA descending, Dept) | $O(N \log N)$ | Dynamic sorting without altering the underlying class's natural order. |

---

## 4. CUSTOM EXCEPTION HIERARCHY & VALIDATION

The application enforces data integrity via a specialized checked exception hierarchy:

```
java.lang.Throwable
   │
   └── java.lang.Exception
          │
          ├── InvalidStudentDataException (Base checked exception)
          │      ├── InvalidCGPAException (Out of [0.0 - 10.0])
          │      └── InvalidStudentIdException (Malformed format)
          │
          ├── DuplicateStudentException (Key collision in HashMap)
          └── StudentNotFoundException (Missing entity during update/delete)
```

### Validation Rules Enforced (`ValidationUtil.java`):
1. **Student ID**: Non-empty, 3-15 alphanumeric characters (Regex: `^[A-Za-z0-9_-]{3,15}$`).
2. **Student Name**: Non-empty, 2-50 characters containing letters, spaces, and dots (Regex: `^[A-Za-z\s.']{2,50}$`).
3. **Age**: Range constrained to $[16, 60]$.
4. **CGPA**: Floating point constrained to $[0.00, 10.00]$.
5. **Phone Number**: Exactly 10 numeric digits (Regex: `^[0-9]{10}$`).
6. **Email**: RFC-compliant pattern (`^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$`).
7. **Marks**: Numeric range $[0.0, 100.0]$.

---

## 5. USER INTERFACE DESIGN & SCREENSHOT WALKTHROUGH

The following section presents the actual graphical user interface captured from the live application.

---

### Screenshot 1: Administrator Dashboard Panel
The primary dashboard presents institutional KPI counters (Total Students, Total Courses, Academic Records, Overall Average CGPA), a summary of the active Collections architecture, and recent audit logs.

![Dashboard Screen](/Users/zoro/.gemini/antigravity/brain/c1ba7f58-2d92-40cd-b6e6-14a379feb8b9/ss_01_dashboard.png)

---

### Screenshot 2: Student Registration & Management (CRUD)
The Student Management interface provides input validation, row-selection field population, and full CRUD operations directly bound to `ArrayList<Student>` and `HashMap<String, Student>`.

![Student Management](/Users/zoro/.gemini/antigravity/brain/c1ba7f58-2d92-40cd-b6e6-14a379feb8b9/ss_02_students.png)

---

### Screenshot 3: Course Catalog & Curriculum Management
Allows administrators to manage departmental courses, credit weighting (1 to 6 credits), and assigned semesters.

![Course Management](/Users/zoro/.gemini/antigravity/brain/c1ba7f58-2d92-40cd-b6e6-14a379feb8b9/ss_03_courses.png)

---

### Screenshot 4: Academic Records & Dynamic Auto-Grading
Administrators enter subject marks (0-100). The system computes letter grades (`A+`, `A`, `B+`, etc.) and grade points in real-time, recalculating the student's cumulative CGPA.

![Academic Records](/Users/zoro/.gemini/antigravity/brain/c1ba7f58-2d92-40cd-b6e6-14a379feb8b9/ss_04_academic_records.png)

---

### Screenshot 5: Dedicated Student Search Interface
Demonstrates the performance difference between an instant $O(1)$ `HashMap` lookup (for Student ID) and a linear search scan across `ArrayList` (for Name and Department).

![Search Panel](/Users/zoro/.gemini/antigravity/brain/c1ba7f58-2d92-40cd-b6e6-14a379feb8b9/ss_05_search.png)

---

### Screenshot 6: Dynamic Sorting Engine
Allows sorting by Student ID, Name, CGPA (high to low), and Department in Ascending or Descending order using `java.util.Comparator`, or direct extraction from `TreeMap<String, Student>`.

![Sorting Panel](/Users/zoro/.gemini/antigravity/brain/c1ba7f58-2d92-40cd-b6e6-14a379feb8b9/ss_06_sorting.png)

---

### Screenshot 7: Audit Trail & Activity History
Displays chronological events from the system-wide and student-level `LinkedList<StudentActivity>`, logging registrations, updates, and grade assignments.

![Activity History](/Users/zoro/.gemini/antigravity/brain/c1ba7f58-2d92-40cd-b6e6-14a379feb8b9/ss_07_activity_history.png)

---

### Screenshot 8: Official Report Generator
Generates formatted text reports (Individual Student Dossier, Department Summary Report, and Master Marksheet) with a one-click **Copy to Clipboard** feature.

![Report Generator](/Users/zoro/.gemini/antigravity/brain/c1ba7f58-2d92-40cd-b6e6-14a379feb8b9/ss_08_reports.png)

---

## 6. TESTING & VERIFICATION SUMMARY

A 9-step automated test suite was executed to verify the core algorithms, collections, and exception paths:

```text
==========================================================================
            COLLEGE STUDENT MANAGEMENT SYSTEM (DESKTOP GUI)               
               B.Tech CSE Semester III - Java Programming                 
==========================================================================
[*] Technology Stack   : Java 21 / 26, Java Swing, Java Collections
[*] Collections Loaded :
    - ArrayList<Student>          : 7 students loaded
    - HashMap<String, Student>    : Fast O(1) Student ID index active
    - TreeMap<String, Student>    : Red-Black O(log N) sorted index active
    - LinkedList<StudentActivity> : Chronological audit trail initialized
    - ArrayList<Course>           : 8 courses available
==========================================================================
--- RUNNING SYSTEM SELF-TEST VERIFICATION ---
[✓] HashMap O(1) Lookup          : Found Rahul Sharma with CGPA 9.33 in 0.010 ms
[✓] TreeMap Red-Black Sorting    : First ID = CE2025005, Last ID = ME2025022
[✓] Comparator (CGPA Descending) : Top Ranker = Priya Patel (10.00)
[✓] Substring Search             : Found match(es) for 'Priya' across ArrayList
[✓] DuplicateStudentException    : Caught Duplicate ID 'CSE2025001'
[✓] InvalidCGPAException         : Caught out-of-bounds CGPA (11.5)
[✓] StudentNotFoundException     : Caught missing ID 'NONEXISTENT999'
[✓] LinkedList Activity Trail    : Logged 16 chronological events
[✓] Report Generator Output      : Generated 1052-byte Department Summary Report

>>> ALL SYSTEM SELF-TEST VERIFICATIONS PASSED SUCCESSFULLY (100%) <<<
```

---

## 7. SAMPLE GENERATED ACADEMIC REPORT

```text
========================================================================
                 COLLEGE STUDENT MANAGEMENT SYSTEM                     
                     INDIVIDUAL STUDENT REPORT                         
========================================================================
Generated On: 02-10-2026 13:25:12

--- PERSONAL & ACADEMIC INFORMATION ---
Student ID     : CSE2025001
Full Name      : Rahul Sharma
Age / Gender   : 19 / Male
Email          : rahul.sharma@college.edu
Phone          : 9876543210
Address        : Hostel Block A, Room 102
Department     : Computer Science & Engineering
Current Sem    : 3
Cumulative GPA : 9.33 / 10.0

--- ACADEMIC PERFORMANCE & COURSE GRADES ---
Course ID  Course Name                    Credits  Marks    Grade    Grade Point 
------------------------------------------------------------------------
CS301      Data Structures & Algorithms   4        88.0     A        9.0         
CS302      Database Management Systems    4        92.5     A+       10.0        
CS303      Java Programming & OOP         4        85.0     A        9.0         

--- STUDENT ACTIVITY & AUDIT TRAIL (LinkedList History) ---
[02-10-2026 13:25:11] Student Registered         : Enrolled into Computer Science & Engineering, Semester 3
[02-10-2026 13:25:11] Orientation Attended       : Attended Academic Orientation 2025
[02-10-2026 13:25:11] Library Registration       : Library Card issued with ID LIB-2025-09
[02-10-2026 13:25:11] Course Enrolled & Graded   : Course: CS301, Marks: 88.0, Grade: A
[02-10-2026 13:25:11] Course Enrolled & Graded   : Course: CS302, Marks: 92.5, Grade: A+
[02-10-2026 13:25:11] Course Enrolled & Graded   : Course: CS303, Marks: 85.0, Grade: A
========================================================================
```

---

## 8. VIVA VOCE REFERENCE GUIDE

### Q1. Why use both `HashMap` and `TreeMap` in the same project?
- `HashMap` utilizes hash buckets to provide average $O(1)$ constant time lookup. However, it does not maintain any element ordering.
- `TreeMap` uses a balanced Red-Black binary search tree to guarantee $O(\log N)$ time complexity while maintaining keys in natural sorted order.
- In this project, `HashMap` is used for fast lookup and duplicate checks by Student ID, while `TreeMap` maintains an auto-sorted index of Student IDs.

### Q2. Why is `LinkedList` used for activity logging instead of `ArrayList`?
- Activity logging involves frequent insertions at the front (`addFirst`) or back (`addLast`).
- In `ArrayList`, inserting at the head requires shifting all $N$ elements, taking $O(N)$ time.
- In `LinkedList`, adding at the head or tail requires updating node pointers, taking guaranteed $O(1)$ time without memory reallocations.

### Q3. How does sorting by CGPA (descending) work?
We use the Java Comparator utility:
```java
Comparator.comparingDouble(Student::getCgpa).reversed();
```
`comparingDouble` extracts the primitive `double` CGPA, and `.reversed()` inverts the order so students with higher CGPAs appear first.

### Q4. What is the difference between `Comparable` and `Comparator`?
- **`Comparable`**: Implemented directly inside the domain model via `compareTo()`. Defines the default or natural ordering (in our case, by `studentId`).
- **`Comparator`**: Implemented externally via `compare()`. Allows multiple independent sorting strategies (e.g., sorting by Name, CGPA, or Department) without modifying the model class.

### Q5. What is the difference between Checked and Unchecked Exceptions?
- **Checked Exceptions** (e.g., `DuplicateStudentException`, `StudentNotFoundException` extending `Exception`) are verified by the compiler. Methods must either handle them with a `try-catch` block or declare them with `throws`.
- **Unchecked Exceptions** (extending `RuntimeException`, e.g., `NumberFormatException`) are not verified at compile time and represent programming bugs or unrecoverable conditions.

---

## 9. CONCLUSION & FUTURE SCOPE

The **College Student Management System** demonstrates core Java and OOP principles, practical use of multiple collections (`ArrayList`, `LinkedList`, `HashMap`, `TreeMap`), custom checked exceptions, input validation, and Java Swing GUI components.

### Potential Future Enhancements:
1. **Persistent Storage**: Implementing Object Serialization (`ObjectInputStream`/`ObjectOutputStream`) or CSV import/export.
2. **Role-Based Authentication**: Adding login interfaces for Administrator, Faculty, and Student roles.
3. **PDF Transcript Export**: Integrating standard PDF generation for student grade cards.
