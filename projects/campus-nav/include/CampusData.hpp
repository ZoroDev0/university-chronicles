#pragma once

#include <string>
#include <vector>

namespace campus {

struct CampusLocation {
    int id;
    std::string name;
};

struct CampusEdge {
    int from;
    int to;
};

// Single authoritative dataset for the 7-vertex, 8-edge campus graph.
inline const std::vector<CampusLocation>& getDefaultLocations() {
    static const std::vector<CampusLocation> locations = {
        {0, "Main Gate"},
        {1, "Administration Office"},
        {2, "Central Library"},
        {3, "Canteen"},
        {4, "Computer Laboratory"},
        {5, "Academic Block"},
        {6, "Auditorium"}
    };
    return locations;
}

inline const std::vector<CampusEdge>& getDefaultEdges() {
    static const std::vector<CampusEdge> edges = {
        {0, 1},
        {0, 2},
        {1, 3},
        {1, 4},
        {2, 5},
        {3, 5},
        {4, 6},
        {5, 6}
    };
    return edges;
}

} // namespace campus
