// StudentMVC.java

// ==========================================
// 1. THE MODEL (Manages data and logic)
// ==========================================
class StudentModel {
    private String studentName;
    private String studentId;

    public String getName() {
        return studentName;
    }

    public void setName(String name) {
        this.studentName = name;
    }

    public String getId() {
        return studentId;
    }

    public void setId(String id) {
        this.studentId = id;
    }
}

// ==========================================
// 2. THE VIEW (Displays data to the user)
// ==========================================
class StudentView {
    // Prints student details to the console/UI
    public void printStudentDetails(String studentName, String studentId) {
        System.out.println("----- STUDENT PROFILE -----");
        System.out.println("ID:   " + studentId);
        System.out.println("Name: " + studentName);
        System.out.println("---------------------------");
    }
}

// ==========================================
// 3. THE CONTROLLER (The bridge between M and V)
// ==========================================
class StudentController {
    private StudentModel model;
    private StudentView view;

    public StudentController(StudentModel model, StudentView view) {
        this.model = model;
        this.view = view;
    }

    // Controls the Model data
    public void setStudentName(String name) {
        model.setName(name);
    }

    public String getStudentName() {
        return model.getName();
    }

    public void setStudentId(String id) {
        model.setId(id);
    }

    public String getStudentId() {
        return model.getId();
    }

    // Directs the View to update itself
    public void updateView() {
        view.printStudentDetails(model.getName(), model.getId());
    }
}

// ==========================================
// MAIN RUNNER CLASS
// ==========================================
public class StudentMVC {
    public static void main(String[] args) {
        
        // Step 1: Fetch/Create student data from a "Database" (Model)
        StudentModel model = retriveStudentFromDatabase();

        // Step 2: Create a UI layout (View)
        StudentView view = new StudentView();

        // Step 3: Initialize the Controller to link them together
        StudentController controller = new StudentController(model, view);

        // Step 4: Display the initial data
        System.out.println("Initial State:");
        controller.updateView();

        // Step 5: Update model data through the controller
        controller.setStudentName("Alex Smith");
        
        // Step 6: Render the updated View
        System.out.println("\nUpdated State:");
        controller.updateView();
    }

    // Helper method to simulate loading dummy data
    private static StudentModel retriveStudentFromDatabase() {
        StudentModel student = new StudentModel();
        student.setName("John Doe");
        student.setId("S10234");
        return student;
    }
}
