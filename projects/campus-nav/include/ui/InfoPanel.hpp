#pragma once

#include "graph/CampusGraph.hpp"
#include "utils/Constants.hpp"

#include <SFML/Graphics.hpp>
#include <string>
#include <vector>

namespace campus::ui {

struct InfoPanelData {
    int selectedNode = -1;
    std::string currentAlgorithm = "None";
    std::string traversalProgress = "Idle";
    std::string currentOperation = "Click any campus node to inspect its connections.";
    std::string algorithmInfo = "Select BFS, DFS, or Shortest Route from the sidebar.";
    std::string frontierLabel = "Queue / Stack";
    std::vector<int> frontierItems;
    std::vector<int> sequenceItems;
    std::string sequenceLabel = "Traversal Order";
    int routeEdgeCount = -1;
};

class InfoPanel {
public:
    void render(sf::RenderTarget& target,
                const sf::Font& regularFont,
                const sf::Font& boldFont,
                const CampusGraph& graph,
                sf::FloatRect bounds,
                const InfoPanelData& data) const;
};

} // namespace campus::ui
