#include "Passenger.h"
#include <iostream>

// ================================================================
//  Passenger.cpp  –  Implementation
// ================================================================

Passenger::Passenger()
    : passengerID(0), name(""), age(0), gender('M'),
      ticketNumber(""), trainID(0) {}

Passenger::Passenger(int pid, const std::string& nm, int ag, char gen,
                     const std::string& ticket, int tid)
    : passengerID(pid), name(nm), age(ag), gender(gen),
      ticketNumber(ticket), trainID(tid) {}

void Passenger::display() const {
    std::cout << "  Passenger ID : " << passengerID  << "\n"
              << "  Name         : " << name          << "\n"
              << "  Age          : " << age           << "\n"
              << "  Gender       : " << gender        << "\n"
              << "  Ticket No    : " << ticketNumber  << "\n"
              << "  Train ID     : " << trainID       << "\n";
}

std::ostream& operator<<(std::ostream& os, const Passenger& p) {
    os << "[" << p.passengerID << "] " << p.name
       << " | Ticket: " << p.ticketNumber
       << " | Train: " << p.trainID;
    return os;
}
