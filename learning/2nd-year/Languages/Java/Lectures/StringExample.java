public class StringExample {
    public static void main(String[] args) {
        String name = "Sasanka";

        String upperCaseName = name.toUpperCase();
        String lowerCaseName = name.toLowerCase();

        System.out.println("Original name: " + name);
        System.out.println("Upper case name: " + upperCaseName);
        System.out.println("Lower case name: " + lowerCaseName);
        System.out.println("Length of the name: " + name.length());
        System.out.println("Character at index 0: " + name.charAt(0));
        System.out.println("Substring from index 0 to 3: " + name.substring(0, 3 ));
    }
}
