#include "algorithms/GraphAlgorithms.hpp"

#include <algorithm>
#include <queue>

namespace campus {

namespace {

std::vector<int> snapshotQueue(std::queue<int> q) {
    std::vector<int> items;
    while (!q.empty()) {
        items.push_back(q.front());
        q.pop();
    }
    return items;
}

void dfsRecursive(const CampusGraph& graph,
                  int current,
                  int parent,
                  std::vector<bool>& visited,
                  std::vector<int>& callStack,
                  TraversalResult& result) {
    visited[current] = true;
    callStack.push_back(current);

    result.order.push_back(current);
    result.events.push_back({
        current,
        parent,
        TraversalEventType::Process,
        result.order,
        callStack,
        "Visit " + graph.getLocationName(current) + " (ID " + std::to_string(current) + ")"
    });

    for (int neighbor : graph.getNeighbors(current)) {
        if (!visited[neighbor]) {
            result.events.push_back({
                neighbor,
                current,
                TraversalEventType::Discover,
                result.order,
                callStack,
                "Explore edge to " + graph.getLocationName(neighbor)
            });
            dfsRecursive(graph, neighbor, current, visited, callStack, result);
        }
    }

    // Backtrack once all reachable neighbours of this vertex are explored.
    result.events.push_back({
        current,
        parent,
        TraversalEventType::Complete,
        result.order,
        callStack,
        "Backtrack from " + graph.getLocationName(current)
    });
    callStack.pop_back();
}

} // namespace

TraversalResult GraphAlgorithms::bfs(const CampusGraph& graph, int startVertex) {
    TraversalResult result;
    result.startVertex = startVertex;

    if (!graph.isValidVertex(startVertex)) {
        result.errorMessage = "Invalid starting vertex ID.";
        return result;
    }

    const int n = graph.vertexCount();
    std::vector<bool> visited(n, false);
    std::queue<int> q;

    // Mark start vertex as visited when enqueued to prevent duplicate enqueuing.
    visited[startVertex] = true;
    q.push(startVertex);

    result.events.push_back({
        startVertex,
        -1,
        TraversalEventType::Discover,
        result.order,
        snapshotQueue(q),
        "Enqueue start: " + graph.getLocationName(startVertex)
    });

    while (!q.empty()) {
        const int current = q.front();
        q.pop();

        result.order.push_back(current);
        result.events.push_back({
            current,
            -1,
            TraversalEventType::Process,
            result.order,
            snapshotQueue(q),
            "Dequeue & visit " + graph.getLocationName(current) + " (ID " + std::to_string(current) + ")"
        });

        for (int neighbor : graph.getNeighbors(current)) {
            if (!visited[neighbor]) {
                visited[neighbor] = true;
                q.push(neighbor);

                result.events.push_back({
                    neighbor,
                    current,
                    TraversalEventType::Discover,
                    result.order,
                    snapshotQueue(q),
                    "Discover & enqueue " + graph.getLocationName(neighbor)
                });
            }
        }

        result.events.push_back({
            current,
            -1,
            TraversalEventType::Complete,
            result.order,
            snapshotQueue(q),
            "Completed " + graph.getLocationName(current)
        });
    }

    result.valid = true;
    return result;
}

TraversalResult GraphAlgorithms::dfs(const CampusGraph& graph, int startVertex) {
    TraversalResult result;
    result.startVertex = startVertex;

    if (!graph.isValidVertex(startVertex)) {
        result.errorMessage = "Invalid starting vertex ID.";
        return result;
    }

    const int n = graph.vertexCount();
    std::vector<bool> visited(n, false);
    std::vector<int> callStack;

    result.events.push_back({
        startVertex,
        -1,
        TraversalEventType::Discover,
        result.order,
        callStack,
        "Start DFS at " + graph.getLocationName(startVertex)
    });

    dfsRecursive(graph, startVertex, -1, visited, callStack, result);

    result.valid = true;
    return result;
}

ShortestPathResult GraphAlgorithms::shortestPathBFS(const CampusGraph& graph, int source, int destination) {
    ShortestPathResult result;
    result.source = source;
    result.destination = destination;

    if (!graph.isValidVertex(source) || !graph.isValidVertex(destination)) {
        result.message = "Invalid source or destination vertex ID.";
        return result;
    }

    if (source == destination) {
        result.found = true;
        result.path = {source};
        result.edgeCount = 0;
        result.message = "Source and destination are the same location.";
        return result;
    }

    const int n = graph.vertexCount();
    std::vector<bool> visited(n, false);
    std::vector<int> parent(n, -1);
    std::queue<int> q;

    visited[source] = true;
    q.push(source);

    bool reached = false;
    while (!q.empty() && !reached) {
        const int current = q.front();
        q.pop();

        for (int neighbor : graph.getNeighbors(current)) {
            if (!visited[neighbor]) {
                visited[neighbor] = true;
                // Store the previous vertex so we can reconstruct the shortest path.
                parent[neighbor] = current;
                q.push(neighbor);

                if (neighbor == destination) {
                    reached = true;
                    break;
                }
            }
        }
    }

    if (!reached) {
        result.message = "No route exists between the selected locations.";
        return result;
    }

    // Reconstruct path from destination back to source using parent pointers.
    for (int v = destination; v != -1; v = parent[v]) {
        result.path.push_back(v);
    }
    std::reverse(result.path.begin(), result.path.end());

    result.found = true;
    result.edgeCount = static_cast<int>(result.path.size()) - 1;
    result.message = "Shortest route found (" + std::to_string(result.edgeCount) + " edges).";
    return result;
}

} // namespace campus
