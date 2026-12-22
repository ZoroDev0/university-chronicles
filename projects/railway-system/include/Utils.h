#pragma once
#include <string>
#include <iostream>

// ================================================================
//  Utils.h  –  Shared display helpers and console utilities
// ================================================================

namespace Utils {

    // ── Console Formatting ────────────────────────────────────────
    void printHeader (const std::string& title);
    void printDivider(char ch = '-', int width = 70);
    void printSuccess(const std::string& msg);
    void printError  (const std::string& msg);
    void printWarning(const std::string& msg);
    void printInfo   (const std::string& msg);

    // ── Input Helpers ─────────────────────────────────────────────
    int         getIntInput   (const std::string& prompt);
    std::string getStringInput(const std::string& prompt);
    char        getCharInput  (const std::string& prompt);

    // ── Time helpers ──────────────────────────────────────────────
    // Compare "HH:MM" strings; returns true if a < b
    bool timeIsBefore(const std::string& a, const std::string& b);

    // ── Pause & Clear ─────────────────────────────────────────────
    void pressEnterToContinue();
    void clearScreen();

    // ── Complexity Info ───────────────────────────────────────────
    void showComplexityInfo(const std::string& algo,
                             const std::string& time,
                             const std::string& space);
}
