#pragma once

#include "algorithms/GraphAlgorithms.hpp"
#include "graph/CampusGraph.hpp"
#include "ui/InfoPanel.hpp"
#include "ui/MapRenderer.hpp"
#include "ui/Sidebar.hpp"
#include "ui/UIComponents.hpp"
#include "utils/Constants.hpp"

#include <SFML/Graphics.hpp>
#include <array>
#include <string>
#include <vector>

namespace campus::ui {

class CampusWindow {
public:
    CampusWindow();
    void run();
    void captureAllScreenshots(const std::string& outputDir);

private:
    enum class PlaybackState {
        Idle,
        Running,
        Paused,
        Finished
    };

    sf::RenderWindow window_;
    sf::Font regularFont_;
    sf::Font boldFont_;
    bool fontLoaded_ = false;

    CampusGraph graph_;
    MapRenderer mapRenderer_;
    Sidebar sidebar_;
    InfoPanel infoPanel_;

    AppMode mode_ = AppMode::Overview;
    sf::Vector2f mousePos_{0.f, 0.f};

    // Selection & traversal state
    int selectedNode_ = 0;
    int hoveredNode_ = -1;
    int startVertex_ = 0;

    PlaybackState playbackState_ = PlaybackState::Idle;
    TraversalResult activeTraversal_;
    std::size_t currentEventIndex_ = 0;
    sf::Clock stepClock_;
    int speedMode_ = 1; // 0 = 0.5x (1.1s), 1 = 1x (0.65s), 2 = 2x (0.32s)
    std::array<NodeVisualState, 7> traversalNodeStates_{};
    int activeEdgeFrom_ = -1;
    int activeEdgeTo_ = -1;

    // Shortest route state
    int routeSource_ = 0;
    int routeDestination_ = 6;
    ShortestPathResult routeResult_;

    // Location search state
    std::string searchQuery_;
    bool searchFocused_ = false;
    std::vector<int> searchResults_;
    std::string searchStatus_ = "Type a location name or ID (0-6) to filter.";

    // Graph Data explorer state
    bool showMatrixTab_ = true;

    bool loadFonts();
    float getStepIntervalSec() const;
    std::string getSpeedLabel() const;

    void handleEvents();
    void update();
    void render();

    // Layout helpers
    sf::FloatRect getTopBarBounds() const;
    sf::FloatRect getBottomBarBounds() const;
    sf::FloatRect getSidebarBounds() const;
    sf::FloatRect getInfoPanelBounds() const;
    sf::FloatRect getWorkspaceBounds() const;
    sf::FloatRect getMapCanvasBounds() const;

    // Actions
    void resetAll();
    void resetTraversal();
    void startTraversal(bool isBfs);
    void advanceTraversalStep();
    void findShortestRoute();
    void executeSearch();
    void switchMode(AppMode newMode);

    // Click handlers
    void handleMouseClick(sf::Vector2f point);
    void handleTextInput(char32_t unicode);

    // Rendering helpers
    void drawTopBar(const std::vector<UIButton>& topButtons);
    void drawBottomBar();
    void drawOverviewView(sf::FloatRect area);
    void drawModeControlsBar(sf::FloatRect barArea);
    void drawGraphDataView(sf::FloatRect area);
    void drawAboutView(sf::FloatRect area);

    std::vector<UIButton> buildTopBarButtons() const;
    std::vector<UIButton> buildModeControlButtons(sf::FloatRect barArea) const;
    MapRenderState buildMapRenderState() const;
    InfoPanelData buildInfoPanelData() const;
};

} // namespace campus::ui
