public class linkdineListExample {
    public static void main(String[] args) {
        // Create a LinkedList to store names
        java.util.LinkedList<String> names = new java.util.LinkedList<>();

        // Add names to the LinkedList
        names.add("Alice");
        names.add("Bob");
        names.add("Charlie");
        names.add("Diana");

        // Display the names
        System.out.println("Names in the LinkedList:");
        for (String name : names) {
            System.out.println(name);
        }

        // Remove a name
        names.remove("Charlie");

        // Display the updated list of names
        System.out.println("\nUpdated Names in the LinkedList:");
        for (String name : names) {
            System.out.println(name);
        }
    }
}
