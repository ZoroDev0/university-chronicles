#include "Analytics.h"
#include "Utils.h"
#include <iostream>
#include <iomanip>
#include <algorithm>
#include <climits>

// ================================================================
//  Analytics.cpp  –  All analytical report functions
// ================================================================

// ──────────────────────────────────────────────────────────────────
//  Route Analytics
// ──────────────────────────────────────────────────────────────────
void Analytics::reportRouteAnalytics(const RailwayNetwork& net) {
    Utils::printHeader("ROUTE ANALYTICS");
    auto most  = net.mostUsedRoute();
    auto least = net.leastUsedRoute();
    std::cout << "  Most  Used Route : " << most.first  << " --> " << most.second  << "\n";
    std::cout << "  Least Used Route : " << least.first << " --> " << least.second << "\n";
}

// ──────────────────────────────────────────────────────────────────
//  Train Analytics
// ──────────────────────────────────────────────────────────────────
void Analytics::reportTrainAnalytics(const std::vector<Train>& trains) {
    Utils::printHeader("TRAIN ANALYTICS");
    if (trains.empty()) { Utils::printWarning("No trains."); return; }

    const Train* most  = &trains[0];
    const Train* least = &trains[0];

    for (const auto& t : trains) {
        if (t.occupancyRate() > most->occupancyRate())  most  = &t;
        if (t.occupancyRate() < least->occupancyRate()) least = &t;
    }

    std::cout << "  Most  Occupied  : [" << most->trainID  << "] " << most->name
              << "  (" << std::fixed << std::setprecision(1)
              << most->occupancyRate()  << "%)\n";
    std::cout << "  Least Occupied  : [" << least->trainID << "] " << least->name
              << "  (" << std::fixed << std::setprecision(1)
              << least->occupancyRate() << "%)\n";

    // Occupancy table
    std::cout << "\n  Occupancy Table:\n";
    Utils::printDivider('-', 55);
    std::cout << "  " << std::left << std::setw(6) << "ID"
              << std::setw(22) << "Train Name"
              << std::setw(12) << "Booked"
              << "Occupancy\n";
    Utils::printDivider('-', 55);
    for (const auto& t : trains) {
        std::cout << "  " << std::setw(6) << t.trainID
                  << std::setw(22) << t.name
                  << std::setw(12) << (t.totalSeats - t.availableSeats)
                  << std::fixed << std::setprecision(1)
                  << t.occupancyRate() << "%\n";
    }
}

// ──────────────────────────────────────────────────────────────────
//  Passenger Analytics
// ──────────────────────────────────────────────────────────────────
void Analytics::reportPassengerAnalytics(const std::vector<Passenger>& pax,
                                          int activeTickets) {
    Utils::printHeader("PASSENGER ANALYTICS");
    std::cout << "  Total Passengers    : " << pax.size()     << "\n";
    std::cout << "  Total Active Tickets: " << activeTickets  << "\n";

    int maleCount = 0, femaleCount = 0, otherCount = 0;
    for (const auto& p : pax) {
        if      (p.gender == 'M') ++maleCount;
        else if (p.gender == 'F') ++femaleCount;
        else                       ++otherCount;
    }
    if (!pax.empty()) {
        std::cout << "  Gender Distribution : M=" << maleCount
                  << "  F=" << femaleCount
                  << "  Other=" << otherCount << "\n";
    }
}

// ──────────────────────────────────────────────────────────────────
//  Schedule Analytics
// ──────────────────────────────────────────────────────────────────
void Analytics::reportScheduleAnalytics(const std::vector<Train>& trains) {
    Utils::printHeader("SCHEDULE ANALYTICS");
    if (trains.empty()) { Utils::printWarning("No trains."); return; }

    int delayed = 0, highPrio = 0;
    for (const auto& t : trains) {
        if (t.isDelayed())    ++delayed;
        if (t.priority == 1)  ++highPrio;
    }
    std::cout << "  Total Trains        : " << trains.size() << "\n";
    std::cout << "  Delayed Trains      : " << delayed       << "\n";
    std::cout << "  High Priority Trains: " << highPrio      << "\n";

    if (delayed > 0) {
        std::cout << "\n  Delayed Train List:\n";
        Utils::printDivider('-', 50);
        for (const auto& t : trains) {
            if (t.isDelayed())
                std::cout << "  [" << t.trainID << "] " << t.name
                          << "  Delay: " << t.delayMinutes << " min\n";
        }
    }
    if (highPrio > 0) {
        std::cout << "\n  High Priority Trains:\n";
        Utils::printDivider('-', 50);
        for (const auto& t : trains) {
            if (t.priority == 1)
                std::cout << "  [" << t.trainID << "] " << t.name
                          << "  (" << t.source << " -> " << t.destination << ")\n";
        }
    }
}

// ──────────────────────────────────────────────────────────────────
//  Full Dashboard
// ──────────────────────────────────────────────────────────────────
void Analytics::displayDashboard(const std::vector<Train>&     trains,
                                   const std::vector<Passenger>& passengers,
                                   const RailwayNetwork&         network,
                                   int                           activeTickets) {
    Utils::printHeader("ANALYTICS DASHBOARD");

    reportTrainAnalytics(trains);
    std::cout << "\n";
    reportPassengerAnalytics(passengers, activeTickets);
    std::cout << "\n";
    reportScheduleAnalytics(trains);
    std::cout << "\n";
    reportRouteAnalytics(network);
}
