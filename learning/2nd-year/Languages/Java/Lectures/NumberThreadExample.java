public class NumberThreadExample {
    public void run() {
        for (int i = 1; i <= 10; i++) {
            System.out.println(i);
            try {
                Thread.sleep(500); // Sleep for 500 milliseconds
            } catch (InterruptedException e) {
                e.printStackTrace();
            }
        }
    }

    public static void main(String[] args) {
        NumberThreadExample nte = new NumberThreadExample();
        Thread t = new Thread(nte);
        t.start();
    }
}
