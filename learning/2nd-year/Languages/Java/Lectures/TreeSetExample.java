public class TreeSetExample {
    public static void main(String[] args) {
        // Create a TreeSet to store student names
        java.util.TreeSet<String> studentNames = new java.util.TreeSet<>();

        // Add student names to the TreeSet
        studentNames.add("Alice");
        studentNames.add("Bob");
        studentNames.add("Charlie");
        studentNames.add("Diana");

        // Display the student names in sorted order
        System.out.println("Student Names (Sorted):");
        for (String name : studentNames) {
            System.out.println(name);
        }

        // Remove a student name
        studentNames.remove("Charlie");

        // Display the updated list of student names
        System.out.println("\nUpdated Student Names (Sorted):");
        for (String name : studentNames) {
            System.out.println(name);
        }
    }
}