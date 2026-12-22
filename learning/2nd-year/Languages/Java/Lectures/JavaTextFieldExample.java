public class JavaTextFieldExample {
    public static void main(String[] args) {
        javax.swing.JFrame frame = new javax.swing.JFrame("Text Field Example");
        frame.setSize(400, 300);
        frame.setDefaultCloseOperation(javax.swing.JFrame.EXIT_ON_CLOSE);
        javax.swing.JTextField textField = new javax.swing.JTextField("Enter text here");
        frame.add(textField);
        frame.setVisible(true);
    }
}
