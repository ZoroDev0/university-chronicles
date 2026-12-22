class one implements Runnable {
    public void run() {
        for (int i = 0; i < 5; i++) {
            System.out.println("Thread One: " + i);
            try {
                Thread.sleep(500);
            } catch (InterruptedException e) {
                e.printStackTrace();
            }
        }
    }
}

public class MyTaskExample {
    public static void main(String[] args) {
        one task1 = new one();
        Thread thread1 = new Thread(task1);
        thread1.start();
    }
}