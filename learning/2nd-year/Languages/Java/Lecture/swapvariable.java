public class swapvariable {
    public static void main(String[] args) {
        int a = 10;
        int b = 20;
        
        a = a + b;
        b = a - b; 
        a = a - b; 
        System.out.println("After swapping without temporary variable: a = " + a + ", b = " + b);
    }
}
