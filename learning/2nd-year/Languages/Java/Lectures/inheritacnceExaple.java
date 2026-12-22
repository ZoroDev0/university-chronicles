public class inheritacnceExaple {
    static class Animal {
        void eat() {
            System.out.println("Animal is eating");
        }
    }

    static class Dog extends Animal {
        void bark() {
            System.out.println("Dog is barking");
        }
    }
    static class Puppy extends Dog {
        void weep() {
            System.out.println("Puppy is weeping");
        }
    }

    public static void main(String[] args) {
        Dog dog = new Dog();
        dog.eat(); // Inherited method from Animal class
        dog.bark(); // Method from Dog class

        Puppy puppy = new Puppy();
        puppy.eat(); // Inherited method from Animal class
        puppy.bark(); // Inherited method from Dog class
        puppy.weep(); // Method from Puppy class
    }
}
