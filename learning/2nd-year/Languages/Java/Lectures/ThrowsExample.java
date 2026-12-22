public class ThrowsExample {

    public static void main(String[] args) throws Exception {
        int age = 17; 
        if (age < 18) {
            throw new Exception("Age must be at least 18.");
        }   
        System.out.println("Age is valid.");
        System.out.println("Continuing...");
    }
}