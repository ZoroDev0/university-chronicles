#pragma once
#include <string>
#include <iostream>

// ================================================================
//  Station.h  –  Graph node representing a railway station
// ================================================================

class Station {
public:
    int         stationID;
    std::string name;
    std::string city;
    int         platformCount;

    // ── Constructors ─────────────────────────────────────────────
    Station();
    Station(int id, const std::string& nm, const std::string& ct, int plat = 2);

    void display() const;

    bool operator==(const Station& o) const { return stationID == o.stationID; }

    friend std::ostream& operator<<(std::ostream& os, const Station& s);
};
