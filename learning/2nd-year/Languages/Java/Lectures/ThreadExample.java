class MyThread extends Thread {
    public void run() {
        int i = 0;
        while (i < 400) {
            System.out.println("I am a thread");
            i++;
        }
    }
}

public class ThreadExample {
    public static void main(String[] args) {
        MyThread t = new MyThread();
        t.start();
        int i = 0;
        while (i < 400) {
            System.out.println("I am a main thread");
            i++;
        }
    }
}