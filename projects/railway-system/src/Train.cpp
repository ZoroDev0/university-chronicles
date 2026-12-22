#include "Train.h"
#include <iomanip>
#include <iostream>

// ================================================================
//  Train.cpp  –  Implementation
// ================================================================

Train::Train()
    : trainID(0), name(""), source(""), destination(""),
      departureTime("00:00"), arrivalTime("00:00"),
      totalSeats(0), availableSeats(0), priority(2),
      delayMinutes(0), routeUsageCount(0) {}

Train::Train(int id, const std::string& nm, const std::string& src,
             const std::string& dst, const std::string& dep,
             const std::string& arr, int total, int avail, int prio)
    : trainID(id), name(nm), source(src), destination(dst),
      departureTime(dep), arrivalTime(arr),
      totalSeats(total), availableSeats(avail), priority(prio),
      delayMinutes(0), routeUsageCount(0) {}

double Train::occupancyRate() const {
    if (totalSeats == 0) return 0.0;
    return (double)(totalSeats - availableSeats) / totalSeats * 100.0;
}

bool Train::isDelayed() const {
    return delayMinutes > 0;
}

void Train::display() const {
    std::string priLabel = (priority == 1) ? "HIGH" :
                           (priority == 2) ? "MEDIUM" : "LOW";
    std::cout << std::left
              << "  ID         : " << trainID        << "\n"
              << "  Name       : " << name           << "\n"
              << "  Route      : " << source << "  -->  " << destination << "\n"
              << "  Departure  : " << departureTime  << "\n"
              << "  Arrival    : " << arrivalTime     << "\n"
              << "  Seats      : " << (totalSeats - availableSeats)
                                   << " / " << totalSeats
                                   << "  (" << std::fixed << std::setprecision(1)
                                   << occupancyRate() << "% occupied)\n"
              << "  Priority   : " << priLabel       << "\n"
              << "  Delay      : " << (delayMinutes > 0
                                       ? std::to_string(delayMinutes) + " min"
                                       : "On Time")  << "\n";
}

std::ostream& operator<<(std::ostream& os, const Train& t) {
    os << "[" << t.trainID << "] " << t.name
       << " (" << t.source << " -> " << t.destination << ")"
       << " Dep:" << t.departureTime;
    return os;
}
