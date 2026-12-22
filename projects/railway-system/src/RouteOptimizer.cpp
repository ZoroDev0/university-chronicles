#include "RouteOptimizer.h"
#include "Utils.h"
#include <iostream>
#include <queue>
#include <unordered_map>
#include <unordered_set>
#include <algorithm>
#include <climits>
#include <iomanip>

// ================================================================
//  RouteOptimizer.cpp
//  DSA Implementations:
//    - BFS      : O(V + E) time, O(V) space  (min stops)
//    - DFS      : O(V + E) time, O(V) space  (all paths)
//    - Dijkstra : O((V + E) log V) time, O(V) space  (min weight)
// ================================================================

// ──────────────────────────────────────────────────────────────────
//  DISPLAY HELPER
// ──────────────────────────────────────────────────────────────────
void RouteOptimizer::displayResult(const RouteResult& r) {
    if (!r.found) {
        Utils::printError("No path found between the specified stations.");
        return;
    }
    Utils::printDivider('-', 60);
    std::cout << "  Algorithm       : " << r.algorithm << "\n";
    std::cout << "  Path            : ";
    for (int i = 0; i < (int)r.path.size(); ++i) {
        std::cout << r.path[i];
        if (i + 1 < (int)r.path.size()) std::cout << " --> ";
    }
    std::cout << "\n";
    std::cout << "  Stops covered   : " << r.totalStops   << "\n";
    if (r.totalDistance > 0)
        std::cout << "  Total Distance  : " << r.totalDistance << " km\n";
    if (r.totalTime > 0)
        std::cout << "  Total Time      : " << r.totalTime     << " min\n";
    Utils::printDivider('-', 60);
}

void RouteOptimizer::displayAllPaths(const std::vector<RouteResult>& paths) {
    if (paths.empty()) {
        Utils::printError("No paths found."); return;
    }
    std::cout << "\n  Found " << paths.size() << " path(s):\n";
    int i = 1;
    for (const auto& r : paths) {
        std::cout << "  Path " << i++ << ": ";
        for (int j = 0; j < (int)r.path.size(); ++j) {
            std::cout << r.path[j];
            if (j + 1 < (int)r.path.size()) std::cout << " --> ";
        }
        std::cout << "  [" << r.totalStops << " stops]\n";
    }
}

// ──────────────────────────────────────────────────────────────────
//  BFS – Minimum Stops
//  Time: O(V + E)  |  Space: O(V)
// ──────────────────────────────────────────────────────────────────
RouteResult RouteOptimizer::bfs(const std::string& source,
                                 const std::string& dest) const {
    RouteResult result;
    result.algorithm     = "BFS (Minimum Stops)";
    result.found         = false;
    result.totalDistance = 0;
    result.totalTime     = 0;
    result.totalStops    = 0;

    const auto& adj = network.getAdjList();
    if (!adj.count(source) || !adj.count(dest)) {
        Utils::printError("Source or destination station not found in graph.");
        return result;
    }

    // BFS queue: each element is a path (vector of stations)
    std::queue<std::vector<std::string>> q;
    std::unordered_set<std::string>      visited;

    q.push({source});
    visited.insert(source);

    while (!q.empty()) {
        auto path = q.front(); q.pop();
        const std::string& cur = path.back();

        if (cur == dest) {
            result.found     = true;
            result.path      = path;
            result.totalStops = (int)path.size() - 2;  // intermediate stops
            if (result.totalStops < 0) result.totalStops = 0;
            return result;
        }

        if (!adj.count(cur)) continue;
        for (const auto& edge : adj.at(cur)) {
            if (!visited.count(edge.destination)) {
                visited.insert(edge.destination);
                auto newPath = path;
                newPath.push_back(edge.destination);
                q.push(newPath);
            }
        }
    }
    return result;  // not found
}

// ──────────────────────────────────────────────────────────────────
//  DFS – All Paths Exploration
//  Time: O(V + E)  |  Space: O(V)
// ──────────────────────────────────────────────────────────────────
void RouteOptimizer::dfsHelper(const std::string& current,
                                const std::string& dest,
                                std::vector<std::string>& path,
                                std::vector<std::string>& visited,
                                std::vector<std::vector<std::string>>& allPaths) const {
    if (current == dest) {
        allPaths.push_back(path);
        return;
    }

    const auto& adj = network.getAdjList();
    if (!adj.count(current)) return;

    for (const auto& edge : adj.at(current)) {
        // Avoid cycles
        if (std::find(visited.begin(), visited.end(), edge.destination) == visited.end()) {
            visited.push_back(edge.destination);
            path.push_back(edge.destination);
            dfsHelper(edge.destination, dest, path, visited, allPaths);
            path.pop_back();
            visited.pop_back();
        }
    }
}

std::vector<RouteResult> RouteOptimizer::dfs(const std::string& source,
                                               const std::string& dest) const {
    std::vector<RouteResult> results;
    const auto& adj = network.getAdjList();

    if (!adj.count(source) || !adj.count(dest)) {
        Utils::printError("Source or destination station not found in graph.");
        return results;
    }

    std::vector<std::vector<std::string>> allPaths;
    std::vector<std::string> path    = {source};
    std::vector<std::string> visited = {source};

    dfsHelper(source, dest, path, visited, allPaths);

    for (const auto& p : allPaths) {
        RouteResult r;
        r.algorithm     = "DFS (Route Exploration)";
        r.found         = true;
        r.path          = p;
        r.totalStops    = (int)p.size() - 2;
        r.totalDistance = 0;
        r.totalTime     = 0;
        results.push_back(r);
    }
    return results;
}

// ──────────────────────────────────────────────────────────────────
//  DIJKSTRA – Shortest Distance
//  Time: O((V + E) log V)  |  Space: O(V)
// ──────────────────────────────────────────────────────────────────
RouteResult RouteOptimizer::dijkstraByDistance(const std::string& source,
                                                const std::string& dest) const {
    RouteResult result;
    result.algorithm     = "Dijkstra (Shortest Distance)";
    result.found         = false;
    result.totalDistance = 0;
    result.totalTime     = 0;
    result.totalStops    = 0;

    const auto& adj = network.getAdjList();
    if (!adj.count(source) || !adj.count(dest)) {
        Utils::printError("Source or destination station not found in graph.");
        return result;
    }

    // dist[node] = min distance from source
    std::unordered_map<std::string, int>         dist;
    std::unordered_map<std::string, std::string> prev;

    for (const auto& [node, _] : adj) {
        dist[node] = INT_MAX;
    }
    dist[source] = 0;

    // Min-heap: {distance, station}
    using PIS = std::pair<int, std::string>;
    std::priority_queue<PIS, std::vector<PIS>, std::greater<PIS>> pq;
    pq.push({0, source});

    while (!pq.empty()) {
        auto [d, u] = pq.top(); pq.pop();

        if (d > dist[u]) continue;  // stale entry

        if (!adj.count(u)) continue;
        for (const auto& edge : adj.at(u)) {
            int nd = dist[u] + edge.distanceKm;
            if (nd < dist[edge.destination]) {
                dist[edge.destination] = nd;
                prev[edge.destination] = u;
                pq.push({nd, edge.destination});
            }
        }
    }

    if (dist[dest] == INT_MAX) return result;  // unreachable

    // Reconstruct path
    std::vector<std::string> path;
    for (std::string at = dest; !at.empty(); at = prev.count(at) ? prev[at] : "") {
        path.push_back(at);
        if (at == source) break;
        if (!prev.count(at)) break;
    }
    std::reverse(path.begin(), path.end());

    result.found         = true;
    result.path          = path;
    result.totalDistance = dist[dest];
    result.totalStops    = (int)path.size() - 2;
    if (result.totalStops < 0) result.totalStops = 0;

    // Compute time along the chosen path
    for (int i = 0; i + 1 < (int)path.size(); ++i) {
        for (const auto& e : adj.at(path[i])) {
            if (e.destination == path[i + 1]) {
                result.totalTime += e.travelTimeMin;
                break;
            }
        }
    }

    return result;
}

// ──────────────────────────────────────────────────────────────────
//  DIJKSTRA – Minimum Travel Time
// ──────────────────────────────────────────────────────────────────
RouteResult RouteOptimizer::dijkstraByTime(const std::string& source,
                                            const std::string& dest) const {
    RouteResult result;
    result.algorithm     = "Dijkstra (Minimum Travel Time)";
    result.found         = false;
    result.totalDistance = 0;
    result.totalTime     = 0;
    result.totalStops    = 0;

    const auto& adj = network.getAdjList();
    if (!adj.count(source) || !adj.count(dest)) {
        Utils::printError("Source or destination station not found in graph.");
        return result;
    }

    std::unordered_map<std::string, int>         timeMap;
    std::unordered_map<std::string, std::string> prev;

    for (const auto& [node, _] : adj) timeMap[node] = INT_MAX;
    timeMap[source] = 0;

    using PIS = std::pair<int, std::string>;
    std::priority_queue<PIS, std::vector<PIS>, std::greater<PIS>> pq;
    pq.push({0, source});

    while (!pq.empty()) {
        auto [t, u] = pq.top(); pq.pop();
        if (t > timeMap[u]) continue;

        if (!adj.count(u)) continue;
        for (const auto& edge : adj.at(u)) {
            int nt = timeMap[u] + edge.travelTimeMin;
            if (nt < timeMap[edge.destination]) {
                timeMap[edge.destination] = nt;
                prev[edge.destination]    = u;
                pq.push({nt, edge.destination});
            }
        }
    }

    if (timeMap[dest] == INT_MAX) return result;

    std::vector<std::string> path;
    for (std::string at = dest; !at.empty(); at = prev.count(at) ? prev[at] : "") {
        path.push_back(at);
        if (at == source) break;
        if (!prev.count(at)) break;
    }
    std::reverse(path.begin(), path.end());

    result.found      = true;
    result.path       = path;
    result.totalTime  = timeMap[dest];
    result.totalStops = (int)path.size() - 2;
    if (result.totalStops < 0) result.totalStops = 0;

    // Compute distance along chosen path
    for (int i = 0; i + 1 < (int)path.size(); ++i) {
        for (const auto& e : adj.at(path[i])) {
            if (e.destination == path[i + 1]) {
                result.totalDistance += e.distanceKm;
                break;
            }
        }
    }

    return result;
}
