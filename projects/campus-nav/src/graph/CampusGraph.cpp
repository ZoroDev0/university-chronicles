#include "graph/CampusGraph.hpp"

#include <algorithm>
#include <cctype>
#include <stdexcept>

namespace campus {

namespace {

std::string toLower(const std::string& text) {
    std::string result = text;
    std::transform(result.begin(), result.end(), result.begin(),
                   [](unsigned char ch) { return static_cast<char>(std::tolower(ch)); });
    return result;
}

} // namespace

CampusGraph::CampusGraph()
    : locations_(getDefaultLocations()),
      edges_(getDefaultEdges()) {
    buildRepresentations();
}

void CampusGraph::buildRepresentations() {
    const int n = static_cast<int>(locations_.size());
    adjacencyMatrix_.assign(n, std::vector<int>(n, 0));
    adjacencyList_.assign(n, {});

    for (const auto& edge : edges_) {
        if (!isValidVertex(edge.from) || !isValidVertex(edge.to) || edge.from == edge.to) {
            continue;
        }

        // Skip duplicate edges so the adjacency list stays clean.
        if (adjacencyMatrix_[edge.from][edge.to] == 1) {
            continue;
        }

        // Undirected graph: mark both directions symmetrically.
        adjacencyMatrix_[edge.from][edge.to] = 1;
        adjacencyMatrix_[edge.to][edge.from] = 1;

        adjacencyList_[edge.from].push_back(edge.to);
        adjacencyList_[edge.to].push_back(edge.from);
    }

    // Sort neighbours in ascending ID order for deterministic BFS/DFS traversal.
    for (auto& neighbors : adjacencyList_) {
        std::sort(neighbors.begin(), neighbors.end());
    }
}

int CampusGraph::vertexCount() const {
    return static_cast<int>(locations_.size());
}

int CampusGraph::edgeCount() const {
    return static_cast<int>(edges_.size());
}

bool CampusGraph::isValidVertex(int id) const {
    return id >= 0 && id < vertexCount();
}

bool CampusGraph::hasEdge(int u, int v) const {
    if (!isValidVertex(u) || !isValidVertex(v)) {
        return false;
    }
    return adjacencyMatrix_[u][v] == 1;
}

const std::string& CampusGraph::getLocationName(int id) const {
    if (!isValidVertex(id)) {
        throw std::out_of_range("Invalid campus location ID");
    }
    return locations_[id].name;
}

int CampusGraph::getDegree(int id) const {
    if (!isValidVertex(id)) {
        return 0;
    }
    return static_cast<int>(adjacencyList_[id].size());
}

const std::vector<int>& CampusGraph::getNeighbors(int id) const {
    static const std::vector<int> empty;
    if (!isValidVertex(id)) {
        return empty;
    }
    return adjacencyList_[id];
}

const std::vector<std::vector<int>>& CampusGraph::getAdjacencyMatrix() const {
    return adjacencyMatrix_;
}

const std::vector<std::vector<int>>& CampusGraph::getAdjacencyList() const {
    return adjacencyList_;
}

const std::vector<CampusLocation>& CampusGraph::getLocations() const {
    return locations_;
}

const std::vector<CampusEdge>& CampusGraph::getEdges() const {
    return edges_;
}

std::vector<int> CampusGraph::searchLocations(const std::string& query) const {
    std::vector<int> matches;
    if (query.empty()) {
        return matches;
    }

    const std::string loweredQuery = toLower(query);

    // Check if the query is a pure non-negative integer ID.
    const bool isNumeric = std::all_of(query.begin(), query.end(), [](unsigned char ch) {
        return std::isdigit(ch) != 0;
    });

    if (isNumeric) {
        try {
            const int id = std::stoi(query);
            if (isValidVertex(id)) {
                matches.push_back(id);
                return matches;
            }
        } catch (const std::exception&) {
            // Fall through to name search if number is out of range.
        }
    }

    for (const auto& loc : locations_) {
        if (toLower(loc.name).find(loweredQuery) != std::string::npos) {
            matches.push_back(loc.id);
        }
    }

    return matches;
}

} // namespace campus
