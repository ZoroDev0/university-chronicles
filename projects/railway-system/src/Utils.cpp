#include "Utils.h"
#include <iostream>
#include <string>
#include <limits>
#include <iomanip>
#ifndef _WIN32
#include <unistd.h>   // isatty, fileno
#endif

// ================================================================
//  Utils.cpp  –  Implementation
// ================================================================

namespace Utils {

void printHeader(const std::string& title) {
    int width = 70;
    std::cout << "\n";
    printDivider('=', width);
    int pad = (width - (int)title.size()) / 2;
    std::cout << std::string(pad, ' ') << title << "\n";
    printDivider('=', width);
}

void printDivider(char ch, int width) {
    std::cout << std::string(width, ch) << "\n";
}

void printSuccess(const std::string& msg) {
    std::cout << "  [OK]  " << msg << "\n";
}

void printError(const std::string& msg) {
    std::cout << "  [ERR] " << msg << "\n";
}

void printWarning(const std::string& msg) {
    std::cout << "  [!]   " << msg << "\n";
}

void printInfo(const std::string& msg) {
    std::cout << "  [i]   " << msg << "\n";
}

int getIntInput(const std::string& prompt) {
    int val;
    while (true) {
        std::cout << "  " << prompt;
        if (std::cin >> val) {
            std::cin.ignore(std::numeric_limits<std::streamsize>::max(), '\n');
            return val;
        }
        if (std::cin.eof()) { std::cout << "\n"; return -1; }  // EOF → return -1
        std::cin.clear();
        std::cin.ignore(std::numeric_limits<std::streamsize>::max(), '\n');
        printError("Invalid input. Please enter an integer.");
    }
}

std::string getStringInput(const std::string& prompt) {
    std::string val;
    std::cout << "  " << prompt;
    std::getline(std::cin, val);
    return val;
}

char getCharInput(const std::string& prompt) {
    std::string line;
    std::cout << "  " << prompt;
    std::getline(std::cin, line);
    return line.empty() ? ' ' : line[0];
}

bool timeIsBefore(const std::string& a, const std::string& b) {
    // "HH:MM" lexicographic comparison works here
    return a < b;
}

void pressEnterToContinue() {
#ifdef _WIN32
    if (!_isatty(_fileno(stdin))) return;
#else
    if (!isatty(fileno(stdin))) return;   // skip if piped/redirected
#endif
    std::cout << "\n  Press ENTER to continue...";
    std::string dummy;
    std::getline(std::cin, dummy);
}

void clearScreen() {
#ifdef _WIN32
    system("cls");
#else
    system("clear");
#endif
}

void showComplexityInfo(const std::string& algo,
                         const std::string& time,
                         const std::string& space) {
    printDivider('-', 50);
    std::cout << "  Algorithm    : " << algo  << "\n"
              << "  Time  Complexity : " << time  << "\n"
              << "  Space Complexity : " << space << "\n";
    printDivider('-', 50);
}

} // namespace Utils
