public class MethodOverridingExample {
    class Animal {
        void display() {
            System.out.println("This is an animal." );
        }
    }

    class Dog extends Animal {
        @Override
        void display() {
            System.out.println("This is a dog.");
        }
    }

    class Cat extends Animal {
        @Override
        void display() {
            System.out.println("This is a cat.");
        }
    }

    public static void main(String[] args) {
        MethodOverridingExample example = new MethodOverridingExample();

        Animal myAnimal = example.new Animal();
        myAnimal.display(); // Output: This is an animal.

        Dog myDog = example.new Dog();
        myDog.display(); // Output: This is a dog.

        Cat myCat = example.new Cat();
        myCat.display(); // Output: This is a cat.
    } 
}
