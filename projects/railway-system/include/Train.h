#pragma once
#include <string>
#include <iostream>

// ============================================================
//  Train.h  –  Core entity representing a train in the system
// ============================================================

class Train {
public:
    // ── Fields ──────────────────────────────────────────────
    int         trainID;
    std::string name;
    std::string source;
    std::string destination;
    std::string departureTime;   // "HH:MM"
    std::string arrivalTime;     // "HH:MM"
    int         totalSeats;
    int         availableSeats;
    int         priority;        // 1=High, 2=Medium, 3=Low
    int         delayMinutes;    // 0 if on time
    int         routeUsageCount; // times this route was used

    // ── Constructors ─────────────────────────────────────────
    Train();
    Train(int id, const std::string& nm, const std::string& src,
          const std::string& dst, const std::string& dep,
          const std::string& arr, int total, int avail, int prio);

    // ── Utilities ────────────────────────────────────────────
    double occupancyRate() const;   // (total - available) / total * 100
    bool   isDelayed()    const;
    void   display()      const;

    // ── Operator Overloading ──────────────────────────────────
    bool operator==(const Train& o) const { return trainID == o.trainID; }
    bool operator< (const Train& o) const { return trainID <  o.trainID; }
    bool operator> (const Train& o) const { return trainID >  o.trainID; }

    friend std::ostream& operator<<(std::ostream& os, const Train& t);
};
