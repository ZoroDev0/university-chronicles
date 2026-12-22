public class insufficentBalance {
     static void withdraw(double amount, double balance) throws Exception {
        if (amount > balance) {
            throw new Exception("Insufficient balance.");
        }
        balance -= amount;
        System.out.println("Withdrawal successful. Remaining balance: " + balance); 
    }

    public static void main(String[] args) {
        double balance = 1000.0; 
        double amountToWithdraw = 1900.0; 
        try {
            withdraw(amountToWithdraw, balance);
        } catch (Exception e) {
            System.out.println("Caught an exception: " + e.getMessage());
        }
    }
}
