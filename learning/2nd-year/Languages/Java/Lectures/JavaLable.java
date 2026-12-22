public class JavaLable {
    public static void main(String[] args) {
        javax.swing.JFrame frame = new javax.swing.JFrame("My First GUI");
        frame.setSize(400, 300);
        frame.setDefaultCloseOperation(javax.swing.JFrame.EXIT_ON_CLOSE);
        javax.swing.JLabel label = new javax.swing.JLabel("Hello, World!");
        frame.add(label);
        frame.setVisible(true);
    }
}
