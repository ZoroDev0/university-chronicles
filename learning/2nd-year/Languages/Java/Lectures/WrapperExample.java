public class WrapperExample {
    public static void main(String[] args) {
        int marks = 90;

        Integer marksObject = marks;

        int newMarks = marksObject;

        System.out.println("Original marks: " + marks);
        System.out.println("Marks as object: " + marksObject);
        System.out.println("New marks: " + newMarks);
    }
}
