import java.util.ArrayList;

public class ArrayListExample {

    public static void main(String[] args) {

        // Create an ArrayList to store student names
        ArrayList<String> studentNames = new ArrayList<>();

        // Add student names to the ArrayList
        studentNames.add("Alice");
        studentNames.add("Bob");
        studentNames.add("Charlie");
        studentNames.add("Diana");

        // Display the student names
        System.out.println("Student Names:");
        for (String name : studentNames) {
            System.out.println(name);
        }

        // Remove a student name
        studentNames.remove("Charlie");

        // Display the updated list of student names
        System.out.println("\nUpdated Student Names:");
        for (String name : studentNames) {
            System.out.println(name);
        }
    }
}