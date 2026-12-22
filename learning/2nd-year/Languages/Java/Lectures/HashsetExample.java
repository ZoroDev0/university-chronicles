import  java.util.HashSet;

public class HashsetExample {

    public static void main(String[] args) {

        // Create a HashSet to store unique integers
        HashSet<Integer> numbers = new HashSet<>();

        // Add elements to the HashSet
        numbers.add(10);
        numbers.add(20);
        numbers.add(30);
        numbers.add(40);
        numbers.add(50);

        // Attempt to add duplicate elements
        numbers.add(30); // Duplicate, will not be added
        numbers.add(40); // Duplicate, will not be added

        // Display the elements in the HashSet
        System.out.println("Elements in the HashSet: " + numbers);

        // Check if an element exists in the HashSet
        int searchElement = 20;
        if (numbers.contains(searchElement)) {
            System.out.println(searchElement + " exists in the HashSet.");
        } else {
            System.out.println(searchElement + " does not exist in the HashSet.");
        }

        // Remove an element from the HashSet
        numbers.remove(10);
        System.out.println("After removing 10, elements in the HashSet: " + numbers);

    }
}