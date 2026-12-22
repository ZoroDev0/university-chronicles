#pragma once
#include "Train.h"
#include "Passenger.h"
#include "RailwayNetwork.h"
#include <vector>
#include <string>

// ================================================================
//  Analytics.h  –  Aggregated analytical reports
// ================================================================

struct AnalyticsReport {
    // Route Analytics
    std::string mostUsedRoute;
    std::string leastUsedRoute;

    // Train Analytics
    int mostOccupiedTrainID;
    int leastOccupiedTrainID;

    // Passenger Analytics
    int totalPassengers;
    int totalActiveTickets;

    // Schedule Analytics
    int delayedTrainCount;
    int highPriorityTrainCount;
};

class Analytics {
public:
    // ── Route Analytics ───────────────────────────────────────────
    static void reportRouteAnalytics   (const RailwayNetwork& net);

    // ── Train Analytics ───────────────────────────────────────────
    static void reportTrainAnalytics   (const std::vector<Train>& trains);

    // ── Passenger Analytics ───────────────────────────────────────
    static void reportPassengerAnalytics(const std::vector<Passenger>& pax,
                                          int activeTickets);

    // ── Schedule Analytics ────────────────────────────────────────
    static void reportScheduleAnalytics (const std::vector<Train>& trains);

    // ── Full Dashboard ────────────────────────────────────────────
    static void displayDashboard(const std::vector<Train>&     trains,
                                  const std::vector<Passenger>& passengers,
                                  const RailwayNetwork&         network,
                                  int                           activeTickets);
};
