#pragma once
#include <string>
#include <iostream>

// ================================================================
//  Passenger.h  –  Entity representing a passenger / booking
// ================================================================

class Passenger {
public:
    // ── Fields ──────────────────────────────────────────────────
    int         passengerID;
    std::string name;
    int         age;
    char        gender;       // 'M' / 'F' / 'O'
    std::string ticketNumber; // e.g. "TKT-0042"
    int         trainID;

    // ── Constructors ─────────────────────────────────────────────
    Passenger();
    Passenger(int pid, const std::string& nm, int ag, char gen,
              const std::string& ticket, int tid);

    // ── Display ──────────────────────────────────────────────────
    void display() const;

    // ── Operator Overloading ──────────────────────────────────────
    bool operator==(const Passenger& o) const { return passengerID == o.passengerID; }

    friend std::ostream& operator<<(std::ostream& os, const Passenger& p);
};
