#include "algorithms/GraphAlgorithms.hpp"
#include "graph/CampusGraph.hpp"

#include <cassert>
#include <iostream>
#include <set>
#include <vector>

namespace {

void assertValidPath(const campus::CampusGraph& graph,
                     const std::vector<int>& path,
                     int expectedSource,
                     int expectedDestination,
                     int expectedEdges) {
    assert(!path.empty());
    assert(path.front() == expectedSource);
    assert(path.back() == expectedDestination);
    assert(static_cast<int>(path.size()) - 1 == expectedEdges);
    for (std::size_t i = 0; i + 1 < path.size(); ++i) {
        assert(graph.hasEdge(path[i], path[i + 1]));
    }
}

void assertUniqueAndComplete(const std::vector<int>& order, int expectedCount) {
    assert(static_cast<int>(order.size()) == expectedCount);
    std::set<int> uniqueVertices(order.begin(), order.end());
    assert(static_cast<int>(uniqueVertices.size()) == expectedCount);
}

} // namespace

int main() {
    campus::CampusGraph graph;

    // 1. Vertex count is 7
    assert(graph.vertexCount() == 7);

    // 2. Edge count is 8
    assert(graph.edgeCount() == 8);

    // 3. Adjacency matrix is symmetric and 4. Diagonal values are zero
    const auto& matrix = graph.getAdjacencyMatrix();
    assert(matrix.size() == 7);
    for (int i = 0; i < 7; ++i) {
        assert(matrix[i].size() == 7);
        assert(matrix[i][i] == 0);
        for (int j = 0; j < 7; ++j) {
            assert(matrix[i][j] == matrix[j][i]);
        }
    }

    const std::vector<std::vector<int>> expectedMatrix = {
        {0, 1, 1, 0, 0, 0, 0},
        {1, 0, 0, 1, 1, 0, 0},
        {1, 0, 0, 0, 0, 1, 0},
        {0, 1, 0, 0, 0, 1, 0},
        {0, 1, 0, 0, 0, 0, 1},
        {0, 0, 1, 1, 0, 0, 1},
        {0, 0, 0, 0, 1, 1, 0}
    };
    assert(matrix == expectedMatrix);

    // 5. Matrix and adjacency list match expected structure
    const std::vector<std::vector<int>> expectedList = {
        {1, 2},
        {0, 3, 4},
        {0, 5},
        {1, 5},
        {1, 6},
        {2, 3, 6},
        {4, 5}
    };
    const auto& adjList = graph.getAdjacencyList();
    assert(adjList == expectedList);

    for (int u = 0; u < 7; ++u) {
        assert(graph.getDegree(u) == static_cast<int>(expectedList[u].size()));
        for (int v = 0; v < 7; ++v) {
            bool inList = false;
            for (int neighbor : adjList[u]) {
                if (neighbor == v) {
                    inList = true;
                    break;
                }
            }
            assert((matrix[u][v] == 1) == inList);
        }
    }

    // 6. Every vertex is reachable from vertex 0 & 7. BFS visits all 7 vertices in expected order
    const auto bfsRes = campus::GraphAlgorithms::bfs(graph, 0);
    assert(bfsRes.valid);
    assertUniqueAndComplete(bfsRes.order, 7);
    assert(bfsRes.order == std::vector<int>({0, 1, 2, 3, 4, 5, 6}));
    assert(!bfsRes.events.empty());

    // 8. DFS visits all 7 vertices in expected recursive ascending-neighbour order
    const auto dfsRes = campus::GraphAlgorithms::dfs(graph, 0);
    assert(dfsRes.valid);
    assertUniqueAndComplete(dfsRes.order, 7);
    assert(dfsRes.order == std::vector<int>({0, 1, 3, 5, 2, 6, 4}));
    assert(!dfsRes.events.empty());

    // 9. No traversal visits the same vertex twice across all starting vertices
    for (int start = 0; start < 7; ++start) {
        const auto b = campus::GraphAlgorithms::bfs(graph, start);
        const auto d = campus::GraphAlgorithms::dfs(graph, start);
        assert(b.valid);
        assert(d.valid);
        assertUniqueAndComplete(b.order, 7);
        assertUniqueAndComplete(d.order, 7);
    }

    // 10. Shortest paths are valid
    const auto sp0to6 = campus::GraphAlgorithms::shortestPathBFS(graph, 0, 6);
    assert(sp0to6.found);
    assert(sp0to6.edgeCount == 3);
    assert(sp0to6.path == std::vector<int>({0, 1, 4, 6}));
    assertValidPath(graph, sp0to6.path, 0, 6, 3);

    // Verify the alternate equal-length route (Main Gate -> Central Library -> Academic Block -> Auditorium) is also valid
    assertValidPath(graph, {0, 2, 5, 6}, 0, 6, 3);

    const auto sp3to4 = campus::GraphAlgorithms::shortestPathBFS(graph, 3, 4);
    assert(sp3to4.found);
    assertValidPath(graph, sp3to4.path, 3, 4, 2);

    // 11. Source equal to destination returns a one-vertex path
    const auto spSame = campus::GraphAlgorithms::shortestPathBFS(graph, 2, 2);
    assert(spSame.found);
    assert(spSame.path == std::vector<int>({2}));
    assert(spSame.edgeCount == 0);

    // 12. Invalid vertex IDs are handled safely
    assert(!campus::GraphAlgorithms::bfs(graph, -1).valid);
    assert(!campus::GraphAlgorithms::bfs(graph, 7).valid);
    assert(!campus::GraphAlgorithms::dfs(graph, -1).valid);
    assert(!campus::GraphAlgorithms::dfs(graph, 99).valid);
    assert(!campus::GraphAlgorithms::shortestPathBFS(graph, -1, 3).found);
    assert(!campus::GraphAlgorithms::shortestPathBFS(graph, 0, 7).found);

    // Location search checks
    assert(graph.searchLocations("0") == std::vector<int>({0}));
    assert(graph.searchLocations("library") == std::vector<int>({2}));
    assert(graph.searchLocations("AUDITORIUM") == std::vector<int>({6}));
    assert(graph.searchLocations("99").empty());

    std::cout << "All Milestone 3 graph and algorithm tests passed!\n";
    return 0;
}
