#pragma once

#include "CampusData.hpp"

#include <string>
#include <vector>

namespace campus {

class CampusGraph {
public:
    CampusGraph();

    int vertexCount() const;
    int edgeCount() const;
    bool isValidVertex(int id) const;
    bool hasEdge(int u, int v) const;

    const std::string& getLocationName(int id) const;
    int getDegree(int id) const;
    const std::vector<int>& getNeighbors(int id) const;

    const std::vector<std::vector<int>>& getAdjacencyMatrix() const;
    const std::vector<std::vector<int>>& getAdjacencyList() const;
    const std::vector<CampusLocation>& getLocations() const;
    const std::vector<CampusEdge>& getEdges() const;

    // Case-insensitive search by location name substring or numeric ID.
    std::vector<int> searchLocations(const std::string& query) const;

private:
    std::vector<CampusLocation> locations_;
    std::vector<CampusEdge> edges_;
    std::vector<std::vector<int>> adjacencyMatrix_;
    std::vector<std::vector<int>> adjacencyList_;

    void buildRepresentations();
};

} // namespace campus
