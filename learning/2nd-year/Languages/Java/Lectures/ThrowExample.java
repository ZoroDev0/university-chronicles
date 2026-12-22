public class ThrowExample {
    public static void main(String[] args) {
        int age = 17; 
        try {
            if (age < 18) {
                throw new Exception("Age must be at least 18.");
            }   
            System.out.println("Age is valid.");
        } catch (Exception e) {
            System.out.println("Caught an exception: " + e.getMessage());
        }
        System.out.println("Continuing...");
    }
}
