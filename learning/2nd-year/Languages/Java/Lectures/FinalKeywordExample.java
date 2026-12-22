class students {
    final int maxMarks = 100;

    final void displayMaxMarks() {
        System.out.println("Maximum marks: " + maxMarks);
    }

}

public class FinalKeywordExample {
    public static void main(String[] args) {
        students student = new students();
        student.displayMaxMarks();
    }
}