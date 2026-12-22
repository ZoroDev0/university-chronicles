#pragma once
#include "RailwayNetwork.h"
#include <string>
#include <vector>

// ================================================================
//  RouteOptimizer.h
//  Responsibilities:
//    - BFS      : minimum-stops path
//    - DFS      : full route exploration
//    - Dijkstra : shortest distance / minimum travel time
// ================================================================

struct RouteResult {
    bool              found;
    std::vector<std::string> path;       // ordered list of stations
    int               totalDistance;     // km  (Dijkstra)
    int               totalTime;         // min (Dijkstra)
    int               totalStops;        // number of intermediate stops
    std::string       algorithm;
};

class RouteOptimizer {
private:
    const RailwayNetwork& network;

    // ── Internal helpers ──────────────────────────────────────────
    void dfsHelper(const std::string& current,
                   const std::string& dest,
                   std::vector<std::string>& path,
                   std::vector<std::string>& visited,
                   std::vector<std::vector<std::string>>& allPaths) const;

public:
    explicit RouteOptimizer(const RailwayNetwork& net) : network(net) {}

    // ── BFS : Minimum Stops ───────────────────────────────────────
    RouteResult bfs(const std::string& source, const std::string& dest) const;

    // ── DFS : Full Route Exploration ──────────────────────────────
    std::vector<RouteResult> dfs(const std::string& source,
                                 const std::string& dest) const;

    // ── Dijkstra : Shortest Distance ──────────────────────────────
    RouteResult dijkstraByDistance(const std::string& source,
                                   const std::string& dest) const;

    // ── Dijkstra : Minimum Travel Time ────────────────────────────
    RouteResult dijkstraByTime    (const std::string& source,
                                   const std::string& dest) const;

    // ── Display helpers ───────────────────────────────────────────
    static void displayResult(const RouteResult& r);
    static void displayAllPaths(const std::vector<RouteResult>& paths);
};
