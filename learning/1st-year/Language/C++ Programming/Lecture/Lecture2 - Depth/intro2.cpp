#include <iostream>    
using std::cout;
using std::endl;    
// Note: Sometimes using namespace too heavy to load, although it is more convenient to write code, it may cause some problems in large projects, so we can avoid using it.
// "::" is the scope resolution operator, it is used to access members of a namespace or class. In this case, we are using it to access the "cout" and "endl" members of the "std" namespace.
int main() {
    cout << "Hello Chai from Zoro" << endl;
    return 0;
}