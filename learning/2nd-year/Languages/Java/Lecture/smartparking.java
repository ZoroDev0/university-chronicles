public class smartparking {
    public static void main(String[] args) {
       int hours = 5;
       int rate = 40;
       int amount = hours * rate;

       boolean electricVehicle = true;
       boolean member = false;

       boolean discount = electricVehicle || member;
       System.out.println("Discount available: " + discount);
       System.out.println("Parking amount: " + amount);

       amount += 50;
       System.out.println("Total amount: " + amount);
    }
}
 