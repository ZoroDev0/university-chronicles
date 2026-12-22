public class JavaFlowLayout {
    public static void main(String[] args) {
        javax.swing.JFrame frame = new javax.swing.JFrame("Flow Layout Example");
        frame.setSize(400, 300);
        frame.setDefaultCloseOperation(javax.swing.JFrame.EXIT_ON_CLOSE);
        java.awt.FlowLayout flowLayout = new java.awt.FlowLayout();
        frame.setLayout(flowLayout);
        javax.swing.JButton button1 = new javax.swing.JButton("Button 1");
        javax.swing.JButton button2 = new javax.swing.JButton("Button 2");
        javax.swing.JButton button3 = new javax.swing.JButton("Button 3");
        frame.add(button1);
        frame.add(button2);
        frame.add(button3);
        frame.setVisible(true);
    }
}
