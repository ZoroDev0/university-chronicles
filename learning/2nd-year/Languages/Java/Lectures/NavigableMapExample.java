public class NavigableMapExample {
    public static void main(String[] args) {
        // Create a NavigableMap to store student names and their grades
        java.util.NavigableMap<String, Integer> studentGrades = new java.util.TreeMap<>();

        // Add student names and their grades to the NavigableMap
        studentGrades.put("Alice", 85);
        studentGrades.put("Bob", 92);
        studentGrades.put("Charlie", 78);
        studentGrades.put("Diana", 90);

        // Display the student names and their grades
        System.out.println("Student Grades:");
        for (java.util.Map.Entry<String, Integer> entry : studentGrades.entrySet()) {
            System.out.println(entry.getKey() + ": " + entry.getValue());
        }

        // Remove a student's grade
        studentGrades.remove("Charlie");

        // Display the updated list of student grades
        System.out.println("\nUpdated Student Grades:");
        for (java.util.Map.Entry<String, Integer> entry : studentGrades.entrySet()) {
            System.out.println(entry.getKey() + ": " + entry.getValue());
        }

        // Demonstrate NavigableMap methods
        System.out.println("\nNavigableMap Methods:");
        System.out.println("First Entry: " + studentGrades.firstEntry());
        System.out.println("Last Entry: " + studentGrades.lastEntry());
        System.out.println("Lower Entry than Bob: " + studentGrades.lowerEntry("Bob"));
        System.out.println("Higher Entry than Bob: " + studentGrades.higherEntry("Bob"));
    }
}
