#include "Station.h"
#include <iostream>

// ================================================================
//  Station.cpp  –  Implementation
// ================================================================

Station::Station()
    : stationID(0), name(""), city(""), platformCount(2) {}

Station::Station(int id, const std::string& nm, const std::string& ct, int plat)
    : stationID(id), name(nm), city(ct), platformCount(plat) {}

void Station::display() const {
    std::cout << "  Station ID : " << stationID     << "\n"
              << "  Name       : " << name           << "\n"
              << "  City       : " << city           << "\n"
              << "  Platforms  : " << platformCount  << "\n";
}

std::ostream& operator<<(std::ostream& os, const Station& s) {
    os << "[" << s.stationID << "] " << s.name << " (" << s.city << ")";
    return os;
}
