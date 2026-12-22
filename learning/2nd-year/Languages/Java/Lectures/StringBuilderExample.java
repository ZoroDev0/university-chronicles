public class StringBuilderExample {
    public static void main(String[] args) {
        StringBuilder name = new StringBuilder("Sasanka");

        name.append(" Kumar");
        name.insert(7, " R");
        name.replace(0, 7, "Sasanka R");
        name.delete(7, 9);
        name.reverse();

        System.out.println("Modified name: " + name);
        System.out.println("Length of the name: " + name.length());
        System.out.println("Character at index 0: " + name.charAt(0));
        System.out.println("Substring from index 0 to 3: " + name.substring(0, 3));
        System.out.println("Reverse the string: " + name.reverse());
    }
}
