#pragma once

#include "graph/CampusGraph.hpp"

#include <string>
#include <vector>

namespace campus {

enum class TraversalEventType {
    Discover,
    Process,
    Complete
};

struct TraversalEvent {
    int vertex = -1;
    int parent = -1;
    TraversalEventType type = TraversalEventType::Discover;
    std::vector<int> traversalOrder;
    std::vector<int> frontierSnapshot; // Queue for BFS, recursion stack for DFS.
    std::string description;
};

struct TraversalResult {
    bool valid = false;
    int startVertex = -1;
    std::vector<int> order;
    std::vector<TraversalEvent> events;
    std::string errorMessage;
};

struct ShortestPathResult {
    bool found = false;
    int source = -1;
    int destination = -1;
    std::vector<int> path;
    int edgeCount = 0;
    std::string message;
};

class GraphAlgorithms {
public:
    static TraversalResult bfs(const CampusGraph& graph, int startVertex);
    static TraversalResult dfs(const CampusGraph& graph, int startVertex);
    static ShortestPathResult shortestPathBFS(const CampusGraph& graph, int source, int destination);
};

} // namespace campus
