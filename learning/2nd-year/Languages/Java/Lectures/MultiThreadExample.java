class studentThread extends Thread{
    private String name;

    studentThread(String name){
        this.name = name;
    }

    public void run() {
        for (int i = 1; i <= 10; i++) {
            System.out.println(name + " is counting: " + i);
            try {
                Thread.sleep(500); // Sleep for 500 milliseconds
            } catch (InterruptedException e) {
                e.printStackTrace();
            }
        }
    }
}

public class MultiThreadExample {
    public static void main(String[] args) {
        studentThread t1 = new studentThread("Student 1");
        studentThread t2 = new studentThread("Student 2");
        studentThread t3 = new studentThread("Student 3");

        t1.start();
        t2.start();
        t3.start();
    }
}