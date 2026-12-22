public class InnerClassesExample {
    private String outerField = "Outer Class Field";

    class InnerClass {
        void display() {
            System.out.println("Accessing outer class field: " + outerField);
        }
    }

    public static void main(String[] args) {
        InnerClassesExample outer = new InnerClassesExample();
        InnerClass inner = outer.new InnerClass();
        inner.display();
    }
}
