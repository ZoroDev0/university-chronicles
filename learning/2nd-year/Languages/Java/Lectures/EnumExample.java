 enum PaymentStatus {
        PENDING,
        COMPLETED,
        FAILED
    }

public class EnumExample {
    public static void main(String[] args) {
        PaymentStatus status = PaymentStatus.COMPLETED;

        switch (status) {
            case PENDING:
                System.out.println("Payment is pending.");
                break;
            case COMPLETED:
                System.out.println("Payment is completed.");
                break;
            case FAILED:
                System.out.println("Payment has failed.");
                break;
        }
    }
}
