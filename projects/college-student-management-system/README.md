# College Student Management System (CSMS)

<!-- uc-header:start -->

<p align="center">
  <img src="https://img.shields.io/badge/College%20project-15131a?style=flat-square" alt="College project">
  <img src="https://img.shields.io/badge/Status-Runs%20locally-5b5650?style=flat-square" alt="Status: Runs locally">
  <img src="https://img.shields.io/badge/Java-30363d?style=flat-square" alt="Java">
  <img src="https://img.shields.io/badge/Swing-30363d?style=flat-square" alt="Swing">
</p>

<p align="center"><a href="College_Student_Management_System_Project_Report.pdf">Report</a> · <a href="../README.md">All projects</a></p>

<p align="center"><img src="screenshots/ss_01_dashboard.png" width="100%" alt="college-student-management-system screenshot"></p>

<!-- uc-header:end -->

<p align="center"><a href="https://chronicles-demos.vercel.app/college-student-management-system/"><b>▶ Watch the demo video</b></a></p>


> **B.Tech CSE Semester III — Java Programming Mini-Project**  
> Developed using **Core Java (JDK 21+)**, **Java Collections Framework**, and **Java Swing GUI**.  
> Pure Standard Java — Zero External Dependencies, No Spring Boot, No JavaFX, No Databases.

---

## 1. Project Title & Overview

**College Student Management System (CSMS)** is a comprehensive desktop application engineered as a Semester III Java mini-project. It automates student lifecycle administration, course catalogs, grading systems, real-time CGPA computations, chronological audit trails, multi-criteria searching, and dynamic sorting.

---

## 2. Problem Statement

Manual or spreadsheet-based academic record management in educational institutions is error-prone, vulnerable to duplicate entries, lacks referential integrity, and suffers from inefficient record lookup and sorting. 

This project provides an intuitive, robust, and strongly-typed desktop software solution designed with object-oriented software engineering principles, comprehensive input validation, custom exception hierarchies, and the optimal selection of data structures from the **Java Collections Framework**.

---

## 3. Project Objectives

- Implement full **CRUD (Create, Read, Update, Delete)** operations on student and course data.
- Demonstrate meaningful real-world usage of **`ArrayList`**, **`LinkedList`**, **`HashMap`**, **`TreeMap`**, and **`Comparator`**.
- Guarantee data integrity using a custom **Checked Exception Hierarchy** and rigorous validation routines.
- Maintain an automated **Audit Trail & Activity Log** for every administrative action.
- Provide real-time grading, semester GPA, and cumulative credit-weighted CGPA calculations.
- Present a clean, multi-tabbed **Java Swing GUI** with interactive tables, forms, and diagnostic reports.

---

## 4. Key Features

1. **Dashboard Overview**: Instant KPI metrics (Total Students, Total Courses, Total Records, Average CGPA) and live collections diagnostic info.
2. **Student Management (CRUD)**: Form validation, unique Student ID enforcement, responsive `JTable` rendering, and detail population on row selection.
3. **Course Catalog**: Course ID, course title, credit weighting, department, and semester associations.
4. **Academic Records & Auto-Grading**:
   - Automatic letter grade and grade point allocation (`90-100: A+`, `80-89: A`, `70-79: B+`, `60-69: B`, `50-59: C`, `40-49: D`, `<40: F`).
   - Dynamic credit-weighted CGPA recalculation upon record addition, update, or deletion:
     $$\text{CGPA} = \frac{\sum (\text{GradePoint}_i \times \text{Credits}_i)}{\sum \text{Credits}_i}$$
5. **Multi-Algorithm Search**:
   - **Student ID Search**: Instant $O(1)$ lookup via `HashMap<String, Student>`.
   - **Name & Department Search**: Case-insensitive substring matching over `ArrayList<Student>`.
6. **Sorting Engine**:
   - Sort by Student ID, Name, CGPA (high to low), or Department.
   - Dual sort directions (Ascending / Descending) powered by `java.util.Comparator`.
   - Direct sorted extraction from `TreeMap<String, Student>` (Red-Black tree).
7. **Audit Trail (Activity History)**:
   - System-wide and student-level chronological timelines maintained in `LinkedList<StudentActivity>`.
8. **Institutional Reports**:
   - **Individual Student Dossier**: Complete academic profile, grade breakdown, and audit log.
   - **Department Summary Report**: Student count, average CGPA, highest CGPA, and lowest CGPA.
   - **Master Academic Report**: Comprehensive marksheet overview.
   - One-click copy to system clipboard.

---

## 5. Technology Stack & Constraints

- **Language**: Java 21 / Compatible Java Standard Edition (JDK 21+)
- **GUI Framework**: Java Swing (`javax.swing`) & Java AWT (`java.awt`)
- **Data Structures**: Java Collections Framework (`java.util.*`)
- **Third-Party Libraries**: None (Standard JDK only)
- **Database**: In-memory collections architecture with synchronized lookup maps

---

## 6. Project Architecture & Directory Structure

```text
CollegeStudentManagementSystem/
│
├── src/
│   ├── model/
│   │   ├── Student.java             # Core student domain model (implements Comparable)
│   │   ├── Course.java              # Academic course model
│   │   ├── Department.java          # Department specifications & constants
│   │   ├── AcademicRecord.java      # Grades, marks, and GPA points calculation
│   │   └── StudentActivity.java     # Historical audit trail entry
│   │
│   ├── manager/
│   │   ├── StudentManager.java      # Business logic, ArrayList, HashMap, TreeMap coordination
│   │   ├── CourseManager.java       # Course catalog management
│   │   ├── AcademicManager.java     # Record processing & credit-weighted CGPA recalculation
│   │   └── ReportGenerator.java     # Text report synthesis & statistical calculations
│   │
│   ├── exception/
│   │   ├── InvalidStudentDataException.java  # Base custom checked exception
│   │   ├── StudentNotFoundException.java     # Thrown when student lookup fails
│   │   ├── DuplicateStudentException.java     # Thrown when student ID collision occurs
│   │   ├── InvalidCGPAException.java         # Thrown when CGPA is out of [0.0 - 10.0]
│   │   └── InvalidStudentIdException.java    # Thrown when student ID format is malformed
│   │
│   ├── gui/
│   │   ├── MainFrame.java           # Top-level window, tabbed navigation, status bar
│   │   ├── DashboardPanel.java      # Overview KPI statistics & collections info
│   │   ├── StudentPanel.java        # Student CRUD interface with JTable & forms
│   │   ├── CoursePanel.java         # Course management panel
│   │   ├── AcademicPanel.java       # Academic grading & CGPA recomputation panel
│   │   ├── SearchPanel.java         # Search interface demonstrating HashMap vs linear scan
│   │   ├── SortingPanel.java        # Sorting interface demonstrating Comparators & TreeMap
│   │   ├── ActivityPanel.java       # LinkedList activity history interface
│   │   └── ReportPanel.java         # Monospaced formatted report viewer
│   │
│   ├── util/
│   │   ├── ValidationUtil.java      # Regex and defensive domain validation
│   │   └── DateUtil.java            # Timestamp formatting utilities
│   │
│   └── Main.java                    # Entry point, sample data loader & EDT launcher
│
├── compile.sh                       # Unix/Mac compilation script
├── run.sh                           # Unix/Mac execution script
└── README.md                        # Documentation & Viva Q&A
```

---

## 7. Java Concepts Demonstrated

| Concept | File / Implementation | Academic Purpose |
| :--- | :--- | :--- |
| **Encapsulation** | `Student.java`, `Course.java`, etc. | All fields declared `private`; access mediated through getters/setters and domain methods. |
| **Constructors** | `Student.java`, `AcademicRecord.java` | Constructor overloading (default vs parameterized). |
| **Object Equality** | `Student.java`, `Course.java` | Overriding `equals()` and `hashCode()` to maintain contracts in hash-based collections. |
| **Comparable Interface** | `Student.java` | Implements `Comparable<Student>` for natural ordering by Student ID. |
| **Comparator & Lambdas** | `StudentManager.java`, `SortingPanel.java` | Dynamic sorting by Name, CGPA descending, and Department using `Comparator.comparing(...)`. |
| **Checked Exceptions** | `exception.*` | Custom exceptions subclassing `java.lang.Exception`. |
| **Exception Hierarchy** | `InvalidCGPAException.java` | Demonstrates inheritance (`InvalidCGPAException` extends `InvalidStudentDataException`). |
| **Defensive Validation** | `ValidationUtil.java` | Regular expressions and range verifications before mutating collections. |
| **Multi-Tier Separation** | `model` $\to$ `manager` $\to$ `gui` | Clean separation of business logic from GUI view presentation. |
| **Thread Safety** | `Main.java` | `SwingUtilities.invokeLater()` ensuring thread confinement to the Event Dispatch Thread (EDT). |

---

## 8. Java Collections Framework — Architectural Rationale

This project intentionally combines multiple collection types to demonstrate their specific runtime characteristics:

```mermaid
graph TD
    SM["StudentManager"] --> AL["ArrayList&lt;Student&gt;<br/>Primary Resizable Storage<br/>O(1) Indexed Access"]
    SM --> HM["HashMap&lt;String, Student&gt;<br/>Key: Student ID<br/>O(1) Average Search & Uniqueness Check"]
    SM --> TM["TreeMap&lt;String, Student&gt;<br/>Key: Student ID<br/>O(log N) Red-Black Tree Natural Sorting"]
    SM --> LL["LinkedList&lt;StudentActivity&gt;<br/>Chronological Audit Trail<br/>O(1) Head/Tail Insertion"]
```

### 1. `ArrayList<Student>`
- **Role**: Master sequential storage for the complete student catalog.
- **Why used**: Provides contiguous memory allocation, fast index-based retrieval $O(1)$, and seamless data binding to Swing `DefaultTableModel`.

### 2. `LinkedList<StudentActivity>`
- **Role**: Maintains the historical activity stream and audit log for both individual students and the system.
- **Why used**: Activity logging consists of frequent insertions at the front (`addFirst`) or back (`addLast`). `LinkedList` performs insertions in $O(1)$ without requiring array resizing or contiguous element shifting.

### 3. `HashMap<String, Student>`
- **Role**: Maps `Student ID -> Student object`.
- **Why used**: Enables near-instant $O(1)$ average time complexity for duplicate verification during registration and instant retrieval by ID during updates.

### 4. `TreeMap<String, Student>`
- **Role**: Secondary index maintaining students in guaranteed lexicographical order of their Student ID.
- **Why used**: Implemented as a Red-Black Tree. Guarantees $O(\log N)$ performance for insertion, deletion, and lookup while always keeping keys sorted without needing manual re-sorting.

### Why both `HashMap` and `TreeMap`?
- **`HashMap`** uses a hash table; operations run in average $O(1)$ time, but the entries are **unordered**.
- **`TreeMap`** uses a self-balancing binary search tree (Red-Black tree); operations run in $O(\log N)$ time, but entries are **always sorted**.
- In this application, `HashMap` is utilized for maximum search throughput, while `TreeMap` provides automatic sorted ranges and natural-order traversal without sorting overhead.

---

## 9. Exception Handling Strategy

The system implements rigorous custom checked exception handling:

```text
java.lang.Exception
   │
   ├── InvalidStudentDataException
   │      ├── InvalidCGPAException
   │      └── InvalidStudentIdException
   ├── StudentNotFoundException
   └── DuplicateStudentException
```

### Granular Try-Catch Pattern:
```java
try {
    Student s = extractStudentFromForm();
    studentManager.addStudent(s);
    JOptionPane.showMessageDialog(this, "Student registered successfully!");
} catch (DuplicateStudentException ex) {
    JOptionPane.showMessageDialog(this, ex.getMessage(), "Duplicate Student", JOptionPane.WARNING_MESSAGE);
} catch (InvalidCGPAException ex) {
    JOptionPane.showMessageDialog(this, ex.getMessage(), "Invalid CGPA", JOptionPane.ERROR_MESSAGE);
} catch (InvalidStudentIdException ex) {
    JOptionPane.showMessageDialog(this, ex.getMessage(), "Invalid ID", JOptionPane.ERROR_MESSAGE);
} catch (InvalidStudentDataException ex) {
    JOptionPane.showMessageDialog(this, ex.getMessage(), "Validation Error", JOptionPane.ERROR_MESSAGE);
} catch (NumberFormatException ex) {
    JOptionPane.showMessageDialog(this, "Please enter numeric values for Age / CGPA.", "Input Error", JOptionPane.ERROR_MESSAGE);
}
```

---

## 10. GUI Layout & Navigation

```
+------------------------------------------------------------------------------------+
| College Student Management System                                      [_][o][X]   |
+------------------------------------------------------------------------------------+
| File  Modules  Help                                                                |
+------------------------------------------------------------------------------------+
| [Dashboard] [Students] [Courses] [Academic Records] [Search] [Sorting] [History].. |
| +--------------------------------------------------------------------------------+ |
| |                                                                                | |
| |                       ACTIVE PANEL (Form / Tables / Reports)                    | |
| |                                                                                | |
| +--------------------------------------------------------------------------------+ |
| Status: Ready | Students: 7 | Courses: 8 | Records: 8 | B.Tech CSE Sem III Project |
+------------------------------------------------------------------------------------+
```

---

## 11. How to Compile & Run

### Prerequisites
- Java Development Kit (JDK 21 or compatible, e.g. OpenJDK 21+)
- Terminal, Command Prompt, or any Java IDE (IntelliJ IDEA, Eclipse, NetBeans, VS Code)

### Option A: Using Provided Scripts (macOS / Linux)
```bash
# 1. Open Terminal in the project root directory
cd "College Student Management System"

# 2. Compile the project
./compile.sh

# 3. Launch the Swing GUI
./run.sh
```

### Option B: Using Standard JDK Terminal Commands
```bash
# 1. Create output bin folder
mkdir -p bin

# 2. Compile all source files
javac -d bin src/*.java src/model/*.java src/manager/*.java src/exception/*.java src/gui/*.java src/util/*.java

# 3. Run the application
java -cp bin Main
```

### Option C: Using IntelliJ IDEA / Eclipse
1. Open the project folder in IntelliJ IDEA or Eclipse.
2. Mark the `src` directory as **Sources Root**.
3. Set Project SDK to **JDK 21** or later.
4. Locate `src/Main.java`, right-click, and select **Run 'Main.main()'**.

---

## 12. Exam Demonstration Walkthrough (20-Step Sequence)

During the practical examination, demonstrate the following steps in sequence:

1. **Launch**: Run `Main.java`. Point out pre-loaded sample data on the Dashboard.
2. **Dashboard Review**: Show metric counters (Total Students, Courses, Average CGPA) and Collections summary.
3. **Register Student**: Navigate to **Students** tab. Enter:
   - ID: `CSE2025099` | Name: `Aditya Sharma` | Age: `20` | Dept: `Computer Science & Engineering` | Sem: `3` | CGPA: `8.50`.
   - Click **Add Student** $\to$ Show popup confirmation $\to$ Show row appear in `JTable`.
4. **Duplicate ID Test**: Try adding `CSE2025099` again.
   - Show `DuplicateStudentException` dialog appearing.
5. **Invalid CGPA Test**: Change CGPA to `12.5`.
   - Show `InvalidCGPAException` dialog ("CGPA must be between 0.00 and 10.00").
6. **Selection & Edit**: Click `CSE2025099` row in `JTable`. Fields auto-populate. Change phone number $\to$ click **Update Student**.
7. **View Student Activity**: Click **View Student Activity Log** $\to$ shows registration and update events from `LinkedList<StudentActivity>`.
8. **Delete Student**: Select `CSE2025099` $\to$ click **Delete Student** $\to$ confirm dialog $\to$ verify removal from table.
9. **Course Catalog**: Open **Courses** tab $\to$ show existing courses $\to$ add a new course `CS306 - Cloud Computing` (Credits: 3).
10. **Academic Record Entry**: Open **Academic Records** tab $\to$ enter ID `CSE2025001`, Course `CS304`, Marks `91.0`.
11. **Auto-Grading Preview**: Point out that typing `91.0` dynamically computes Grade `A+` and Grade Point `10.0` in real-time.
12. **Record Save & CGPA Update**: Click **Add Record** $\to$ show dialog confirming that student's cumulative CGPA has been recalculated based on credit weighting!
13. **Search by ID**: Open **Search** tab $\to$ select "Student ID" $\to$ enter `CSE2025001` $\to$ click **Search**.
    - Point out diagnostic label: *"Direct HashMap O(1) key lookup on ID 'CSE2025001' found in 0.04 ms."*
14. **Search by Name / Dept**: Switch to "Name" $\to$ type `Priya` $\to$ show case-insensitive matching across `ArrayList`.
15. **Sorting by Name**: Open **Sorting** tab $\to$ select "Name" $\to$ Ascending $\to$ click **Sort Now**. Table sorts alphabetically.
16. **Sorting by CGPA**: Select "CGPA" $\to$ Descending $\to$ click **Sort Now**. Table sorts from highest to lowest ranker.
17. **TreeMap Demonstration**: Click **Fetch via TreeMap (Auto Sorted)**. Explain to examiner how `TreeMap` maintains natural order of keys using a balanced Red-Black tree.
18. **Audit Trail**: Open **Activity History** tab $\to$ view complete chronological log of all additions, updates, and grading.
19. **Report Generation**: Open **Reports** tab:
    - Select **Individual Student Dossier** for `CSE2025001` $\to$ click **Generate Report**.
    - Switch to **Department Summary Report** $\to$ click **Generate Report** (shows min/max/average CGPA per department).
    - Click **Copy to Clipboard**.
20. **Code & Collections Explanation**: Present classes and explain mapping to examiners.

---

## 13. Comprehensive Viva Voce Questions & Answers

### Q1. Why is `ArrayList` used in this project?
**Ans**: `ArrayList` is a resizable-array implementation of the `List` interface. It provides contiguous memory allocation with amortized $O(1)$ append operations and fast $O(1)$ random access by index (`get(index)`), making it ideal for storing students and binding with the `DefaultTableModel` of Swing `JTable`.

### Q2. Why is `LinkedList` used for activity history?
**Ans**: `LinkedList` is a doubly-linked list where each node holds data and references to the next and previous nodes. Chronological logging requires frequent insertions at the beginning or end of the list. In `LinkedList`, `addFirst()` and `addLast()` run in guaranteed $O(1)$ time without requiring array resizing or shifting elements.

### Q3. Why is `HashMap` used?
**Ans**: `HashMap` is a hash-table-based implementation of the `Map` interface. It provides average $O(1)$ time complexity for `put()` and `get()` operations by calculating the key's hash code and bucket index. It is used here to map `Student ID -> Student object`, enabling instant lookups and fast duplicate ID validation.

### Q4. Why is `TreeMap` used?
**Ans**: `TreeMap` is a NavigableMap backed by a self-balancing **Red-Black Tree**. It guarantees $O(\log N)$ time complexity for `containsKey`, `get`, `put`, and `remove`. Keys are stored in natural sorted order (or according to a custom Comparator), ensuring the student list remains sorted by Student ID automatically.

### Q5. What is the fundamental difference between `HashMap` and `TreeMap`?
**Ans**:
- **Internal Structure**: `HashMap` uses an array of buckets (nodes/linked lists/trees); `TreeMap` uses a balanced Red-Black binary search tree.
- **Ordering**: `HashMap` provides **no ordering guarantee**; `TreeMap` keeps keys **sorted** in natural or comparator order.
- **Time Complexity**: `HashMap` is $O(1)$ average; `TreeMap` is $O(\log N)$.
- **Null Keys**: `HashMap` permits one `null` key; `TreeMap` does not allow `null` keys when using natural ordering.

### Q6. What is the difference between `ArrayList` and `LinkedList`?
**Ans**:
- `ArrayList` is backed by a dynamic array; `LinkedList` is backed by doubly-linked nodes.
- `ArrayList` provides $O(1)$ random access by index; `LinkedList` requires $O(N)$ sequential traversal to access an index.
- Inserting or deleting in the middle of an `ArrayList` requires $O(N)$ element shifting; `LinkedList` inserts in $O(1)$ once the node pointer is found.
- `LinkedList` consumes more memory per element due to node pointer overhead.

### Q7. What is Encapsulation and how is it demonstrated?
**Ans**: Encapsulation is the OOP principle of bundling data and methods that operate on that data inside a single unit (class) while restricting direct outside access. In `Student.java`, all attributes (`studentId`, `cgpa`, `email`) are declared `private`, and access is controlled via public getters, setters, and validation logic.

### Q8. What is Inheritance and where is it applied?
**Ans**: Inheritance allows a subclass to acquire properties and behavior from a superclass. In this project:
- `InvalidCGPAException` and `InvalidStudentIdException` inherit from `InvalidStudentDataException`, which in turn inherits from `java.lang.Exception`.
- GUI panels (`StudentPanel`, `CoursePanel`) inherit from `javax.swing.JPanel`.
- `MainFrame` inherits from `javax.swing.JFrame`.

### Q9. What is Polymorphism in this project?
**Ans**:
- **Compile-time (Overloading)**: Multiple constructors in `Student.java` and `AcademicRecord.java`.
- **Runtime (Overriding)**: Overriding `toString()`, `equals()`, and `hashCode()` in model classes, and implementing `Comparable<Student>.compareTo()`.

### Q10. What is Exception Handling and why use `try-catch-finally`?
**Ans**: Exception handling is a structured mechanism to intercept and recover from runtime errors without crashing the program.
- `try`: Encloses code that might throw an exception.
- `catch`: Intercepts and handles specific exceptions gracefully (e.g. showing a user-friendly `JOptionPane`).
- `finally`: Executes cleanup routines regardless of whether an exception occurred.
- `throw`: Explicitly triggers an exception.
- `throws`: Declares in the method signature that it may throw checked exceptions.

### Q11. What is the difference between Checked and Unchecked Exceptions?
**Ans**:
- **Checked Exceptions**: Subclasses of `java.lang.Exception` (excluding `RuntimeException`). The Java compiler forces them to be either caught (`try-catch`) or declared (`throws`). Examples in our project: `DuplicateStudentException`, `StudentNotFoundException`.
- **Unchecked Exceptions**: Subclasses of `RuntimeException`. Not verified at compile time. Examples: `NullPointerException`, `NumberFormatException`.

### Q12. Why create Custom Exceptions instead of using standard ones?
**Ans**: Custom exceptions provide explicit domain semantic meaning, improve code clarity, enable fine-grained error recovery in the GUI layer, and allow specialized diagnostic error messages (e.g., differentiating between a general data format issue and a duplicate student ID).

### Q13. What is a `Comparator` and how does it differ from `Comparable`?
**Ans**:
- **`Comparable`**: Defines the *natural ordering* of a class via `compareTo(T other)` inside the class itself. `Student` implements `Comparable<Student>` to order by `studentId`.
- **`Comparator`**: Defines *external or alternative orderings* via `compare(T o1, T o2)`. It allows dynamic sorting across different attributes (Name, CGPA descending, Department) without modifying the model class.

### Q14. How does sorting by CGPA work in this system?
**Ans**: We use Java 8+ Comparator utility:
```java
Comparator.comparingDouble(Student::getCgpa).reversed();
```
`comparingDouble` extracts the primitive `double` CGPA, and `.reversed()` inverts the order so the highest CGPA appears first.

### Q15. Why choose Java Swing for desktop GUI development?
**Ans**: Java Swing is a mature, lightweight, cross-platform GUI toolkit bundled directly inside the Java SE runtime (`javax.swing`). It requires no third-party installations, runs portably across Windows, macOS, and Linux, and provides rich components like `JTable`, `JTabbedPane`, and `JSplitPane`.

### Q16. What is a `JTable` and what is `DefaultTableModel`?
**Ans**: `JTable` is a Swing UI component for rendering two-dimensional tabular data. It follows the MVC design pattern: `JTable` is the View, while `DefaultTableModel` is the Model that manages the underlying vector/array of row and column data. Modifying `DefaultTableModel` automatically repaints the `JTable`.

### Q17. What does CRUD stand for?
**Ans**: CRUD stands for **Create** (registering a student), **Read** (viewing in `JTable` and reports), **Update** (modifying existing student records), and **Delete** (removing a student from collections after confirmation).

### Q18. Why use Constructors?
**Ans**: Constructors are special member methods called when an object is instantiated using `new`. They initialize the object's instance variables into a valid, consistent state and ensure required properties (e.g. `studentId`) are set upon creation.

### Q19. Why should instance variables be declared `private`?
**Ans**: Declaring variables `private` enforces information hiding. It prevents external classes from directly altering an object's internal state into an invalid configuration (e.g., setting a negative age or a CGPA of 15.0), ensuring all updates pass through validated setter methods.

### Q20. How is CGPA calculated and validated in this project?
**Ans**:
- **Validation**: `ValidationUtil.validateCGPA(double cgpa)` verifies that $0.0 \le \text{cgpa} \le 10.0$; otherwise, an `InvalidCGPAException` is thrown.
- **Calculation**: Cumulative GPA is computed based on credit-weighted grade points from `AcademicRecord`:
  $$\text{CGPA} = \frac{\sum (\text{GradePoint} \times \text{CourseCredits})}{\sum \text{CourseCredits}}$$
  The result is rounded to two decimal places and updated across `studentList`, `studentMap`, and `studentTreeMap`.

---

## 14. Future Enhancements

- **File Persistence**: Implement Object Serialization (`ObjectOutputStream`/`ObjectInputStream`) or CSV import/export to persist student records to disk between application sessions.
- **Role-Based Access Control (RBAC)**: Authentication login dialog separating Administrator, Faculty, and Student access levels.
- **PDF Exporting**: Native PDF generation for formal student transcripts and grade cards.
- **Attendance Tracking**: Additional module tracking subject-wise attendance percentages.

---

## 15. License & Academic Attribution

This project is created strictly for academic and educational evaluation as part of the **B.Tech CSE Semester III Java Programming Examination**.  
All rights reserved © 2026.

<!-- uc-footer:start -->

---

<p align="center"><a href="../README.md">← All projects</a> · <a href="../../README.md">University Chronicles</a> · Made by <a href="https://github.com/ZoroDev0">Zoro</a></p>

<!-- uc-footer:end -->
