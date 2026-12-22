#pragma once

#include "graph/CampusGraph.hpp"
#include "utils/Constants.hpp"

#include <SFML/Graphics.hpp>
#include <array>
#include <vector>

namespace campus::ui {

struct MapRenderState {
    int selectedNode = -1;
    int hoveredNode = -1;
    int activeEdgeFrom = -1;
    int activeEdgeTo = -1;
    std::array<NodeVisualState, 7> nodeStates{};
    std::vector<int> shortestPath;
    bool highlightNeighbors = true;
};

class MapRenderer {
public:
    void render(sf::RenderTarget& target,
                const sf::Font& regularFont,
                const sf::Font& boldFont,
                const CampusGraph& graph,
                sf::FloatRect canvasBounds,
                const MapRenderState& state) const;

    int hitTestNode(sf::Vector2f point, sf::FloatRect canvasBounds) const;

private:
    sf::Vector2f getNodePosition(int id, sf::FloatRect canvasBounds) const;
};

} // namespace campus::ui
