import java.util.HashMap;
import java.util.Map;

public class TraversingXHasMapExample {
    public static void main(String[] args) {
        // Create a HashMap to store student IDs and names
        HashMap<Integer, String> studentMap = new HashMap<>();

        // Add student data to the HashMap
        studentMap.put(101, "Alice");
        studentMap.put(102, "Bob");
        studentMap.put(103, "Charlie");
        studentMap.put(104, "Diana");

        // Display the student data using entrySet()
        System.out.println("Student Data (Using entrySet()):");
        for (Map.Entry<Integer, String> entry : studentMap.entrySet()) {
            System.out.println("ID: " + entry.getKey() + ", Name: " + entry.getValue());
        }

        // Display the student data using keySet()
        System.out.println("\nStudent Data (Using keySet()):");
        for (Integer id : studentMap.keySet()) {
            System.out.println("ID: " + id + ", Name: " + studentMap.get(id));
        }

        // Display the student data using values()
        System.out.println("\nStudent Names (Using values()):");
        for (String name : studentMap.values()) {
            System.out.println("Name: " + name);
        }
    }
}