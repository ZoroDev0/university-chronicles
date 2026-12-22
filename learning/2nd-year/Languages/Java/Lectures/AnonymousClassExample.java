interface Payment {
    void pay(int amount);
}

public class AnonymousClassExample {
    public static void main(String[] args) {
        Payment payment = new Payment() {
            @Override
            public void pay(int amount) {
                System.out.println("Payment of " + amount + " is successful.");
            }
        };

        payment.pay(100);
    }
}