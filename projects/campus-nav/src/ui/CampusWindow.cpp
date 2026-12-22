#include "ui/CampusWindow.hpp"

#include <algorithm>
#include <iostream>
#include <sstream>

namespace campus::ui {

CampusWindow::CampusWindow()
    : window_(sf::VideoMode({layout::DefaultWindowWidth, layout::DefaultWindowHeight}),
              "CAMPUS NAV - Smart Campus Navigation System") {
    window_.setFramerateLimit(60);
    fontLoaded_ = loadFonts();
    traversalNodeStates_.fill(NodeVisualState::Default);
}

bool CampusWindow::loadFonts() {
    const std::vector<std::string> regularCandidates = {
        "assets/fonts/Roboto-Regular.ttf",
        "../assets/fonts/Roboto-Regular.ttf",
        "/System/Library/Fonts/Supplemental/Arial.ttf"
    };
    const std::vector<std::string> boldCandidates = {
        "assets/fonts/Roboto-Bold.ttf",
        "../assets/fonts/Roboto-Bold.ttf",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
    };

    bool regOk = false;
    for (const auto& p : regularCandidates) {
        if (regularFont_.openFromFile(p)) {
            regOk = true;
            break;
        }
    }

    bool boldOk = false;
    for (const auto& p : boldCandidates) {
        if (boldFont_.openFromFile(p)) {
            boldOk = true;
            break;
        }
    }

    if (regOk && !boldOk) {
        boldFont_ = regularFont_;
        boldOk = true;
    }

    if (!regOk) {
        std::cerr << "Warning: Could not load font files from assets/fonts.\n";
    }
    return regOk && boldOk;
}

float CampusWindow::getStepIntervalSec() const {
    if (speedMode_ == 0) {
        return 1.15f;
    }
    if (speedMode_ == 2) {
        return 0.30f;
    }
    return 0.65f;
}

std::string CampusWindow::getSpeedLabel() const {
    if (speedMode_ == 0) {
        return "0.5x";
    }
    if (speedMode_ == 2) {
        return "2x";
    }
    return "1x";
}

void CampusWindow::run() {
    while (window_.isOpen()) {
        handleEvents();
        update();
        render();
    }
}

void CampusWindow::captureAllScreenshots(const std::string& outputDir) {
    if (!fontLoaded_) {
        return;
    }

    auto saveFrame = [&](const std::string& filename) {
        while (window_.pollEvent()) {}
        render();
        render();
        sf::Texture tex(window_.getSize());
        tex.update(window_);
        const sf::Image img = tex.copyToImage();
        if (!img.saveToFile(outputDir + "/" + filename)) {
            std::cerr << "Failed to save screenshot: " << filename << "\n";
        }
    };

    // 0. System Architecture Diagram (rendered offscreen at 1200x440)
    {
        sf::RenderTexture rt({1200, 440});
        rt.clear(colors::BackgroundMain);

        // Two layer containers: campus_core vs CampusNAV UI
        drawRoundedPanel(rt, {{28.f, 24.f}, {560.f, 392.f}}, 14.f,
                         colors::BackgroundSecondary, sf::Color(56, 189, 248, 120), 1.5f);
        drawRoundedPanel(rt, {{612.f, 24.f}, {560.f, 392.f}}, 14.f,
                         colors::BackgroundSecondary, sf::Color(167, 139, 250, 120), 1.5f);

        sf::Text coreHdr(boldFont_, "campus_core  (Pure C++17 - Zero SFML Dependencies)", 14);
        coreHdr.setFillColor(colors::PrimaryAccent);
        coreHdr.setPosition({48.f, 40.f});
        rt.draw(coreHdr);

        sf::Text uiHdr(boldFont_, "CampusNAV  (SFML 3.1.0 Desktop UI Layer)", 14);
        uiHdr.setFillColor(colors::SecondaryAccent);
        uiHdr.setPosition({632.f, 40.f});
        rt.draw(uiHdr);

        auto drawBox = [&](sf::FloatRect rect, const std::string& title, const std::string& sub, sf::Color accent) {
            drawShadowedCard(rt, rect, 10.f, colors::Panel, accent, 1.4f);
            sf::Text t(boldFont_, title, 14);
            t.setFillColor(colors::TextMain);
            t.setPosition({rect.position.x + 14.f, rect.position.y + 12.f});
            rt.draw(t);
            sf::Text s(regularFont_, sub, 12);
            s.setFillColor(colors::TextMuted);
            s.setPosition({rect.position.x + 14.f, rect.position.y + 34.f});
            rt.draw(s);
        };

        auto drawArrow = [&](sf::Vector2f a, sf::Vector2f b, sf::Color col) {
            const sf::Vector2f d = b - a;
            const float len = std::hypot(d.x, d.y);
            const float angleDeg = std::atan2(d.y, d.x) * 180.f / 3.14159265f;
            sf::RectangleShape line({std::max(1.f, len - 8.f), 2.5f});
            line.setOrigin({0.f, 1.25f});
            line.setPosition(a);
            line.setRotation(sf::degrees(angleDeg));
            line.setFillColor(col);
            rt.draw(line);

            sf::ConvexShape head(3);
            head.setPoint(0, {0.f, 0.f});
            head.setPoint(1, {-10.f, -5.5f});
            head.setPoint(2, {-10.f, 5.5f});
            head.setPosition(b);
            head.setRotation(sf::degrees(angleDeg));
            head.setFillColor(col);
            rt.draw(head);
        };

        drawBox({{52.f, 92.f}, {230.f, 68.f}}, "CampusData.hpp", "7 Locations, 8 Edges", colors::PrimaryAccent);
        drawBox({{330.f, 92.f}, {234.f, 68.f}}, "CampusGraph", "7x7 Matrix + Adj List", colors::PrimaryAccent);
        drawBox({{52.f, 212.f}, {230.f, 68.f}}, "GraphAlgorithms", "BFS, DFS, Shortest Path", colors::Success);
        drawBox({{330.f, 212.f}, {234.f, 68.f}}, "TraversalEvent Stream", "Discover / Process / Complete", colors::Warning);

        drawBox({{636.f, 152.f}, {234.f, 76.f}}, "CampusWindow", "Event Loop & App State", colors::SecondaryAccent);
        drawBox({{920.f, 84.f}, {228.f, 64.f}}, "MapRenderer", "Nodes, Edges & States", colors::PrimaryAccent);
        drawBox({{920.f, 174.f}, {228.f, 64.f}}, "Sidebar", "8 Navigation Modes", colors::PrimaryAccent);
        drawBox({{920.f, 264.f}, {228.f, 64.f}}, "InfoPanel", "Inspector & Queue/Stack", colors::PrimaryAccent);

        drawArrow({282.f, 126.f}, {330.f, 126.f}, colors::PrimaryAccent);
        drawArrow({282.f, 246.f}, {330.f, 246.f}, colors::Success);
        drawArrow({564.f, 246.f}, {636.f, 198.f}, colors::Warning);
        drawArrow({564.f, 126.f}, {636.f, 176.f}, colors::PrimaryAccent);
        drawArrow({870.f, 174.f}, {920.f, 116.f}, colors::SecondaryAccent);
        drawArrow({870.f, 190.f}, {920.f, 206.f}, colors::SecondaryAccent);
        drawArrow({870.f, 206.f}, {920.f, 296.f}, colors::SecondaryAccent);

        sf::Text cap(regularFont_, "Independently testable via CTest without a GUI window.", 12);
        cap.setFillColor(colors::TextMuted);
        cap.setPosition({52.f, 368.f});
        rt.draw(cap);

        rt.display();
        (void)rt.getTexture().copyToImage().saveToFile(outputDir + "/00-architecture.png");
    }

    // 1. Overview
    switchMode(AppMode::Overview);
    saveFrame("01-overview.png");

    // 2. Campus Map with Administration Office selected
    switchMode(AppMode::CampusMap);
    selectedNode_ = 1;
    saveFrame("02-campus-map.png");

    // 3. BFS Traversal mid-execution
    switchMode(AppMode::BfsTraversal);
    startVertex_ = 0;
    activeTraversal_ = GraphAlgorithms::bfs(graph_, 0);
    playbackState_ = PlaybackState::Paused;
    for (int i = 0; i < 8; ++i) {
        advanceTraversalStep();
    }
    saveFrame("03-bfs-traversal.png");

    // 4. DFS Traversal mid-execution
    switchMode(AppMode::DfsTraversal);
    startVertex_ = 0;
    activeTraversal_ = GraphAlgorithms::dfs(graph_, 0);
    playbackState_ = PlaybackState::Paused;
    for (int i = 0; i < 6; ++i) {
        advanceTraversalStep();
    }
    saveFrame("04-dfs-traversal.png");

    // 5. Shortest Route (Main Gate -> Auditorium)
    switchMode(AppMode::ShortestRoute);
    routeSource_ = 0;
    routeDestination_ = 6;
    findShortestRoute();
    saveFrame("05-shortest-route.png");

    // 6. Adjacency Matrix
    switchMode(AppMode::GraphData);
    showMatrixTab_ = true;
    saveFrame("06-adjacency-matrix.png");

    // 7. Adjacency List
    showMatrixTab_ = false;
    saveFrame("07-adjacency-list.png");

    window_.close();
}

void CampusWindow::handleEvents() {
    while (const std::optional event = window_.pollEvent()) {
        if (event->is<sf::Event::Closed>()) {
            window_.close();
        } else if (const auto* resized = event->getIf<sf::Event::Resized>()) {
            const float w = std::max(1020.f, static_cast<float>(resized->size.x));
            const float h = std::max(680.f, static_cast<float>(resized->size.y));
            sf::View view(sf::FloatRect({0.f, 0.f}, {w, h}));
            window_.setView(view);
        } else if (const auto* moved = event->getIf<sf::Event::MouseMoved>()) {
            mousePos_ = {static_cast<float>(moved->position.x), static_cast<float>(moved->position.y)};
            if (mode_ != AppMode::Overview && mode_ != AppMode::GraphData && mode_ != AppMode::AboutProject) {
                hoveredNode_ = mapRenderer_.hitTestNode(mousePos_, getMapCanvasBounds());
            } else {
                hoveredNode_ = -1;
            }
        } else if (const auto* pressed = event->getIf<sf::Event::MouseButtonPressed>()) {
            if (pressed->button == sf::Mouse::Button::Left) {
                handleMouseClick({static_cast<float>(pressed->position.x),
                                  static_cast<float>(pressed->position.y)});
            }
        } else if (const auto* textEvt = event->getIf<sf::Event::TextEntered>()) {
            handleTextInput(textEvt->unicode);
        } else if (const auto* keyEvt = event->getIf<sf::Event::KeyPressed>()) {
            if (mode_ == AppMode::LocationSearch && searchFocused_) {
                if (keyEvt->code == sf::Keyboard::Key::Enter) {
                    executeSearch();
                } else if (keyEvt->code == sf::Keyboard::Key::Backspace && !searchQuery_.empty()) {
                    searchQuery_.pop_back();
                    executeSearch();
                }
            }
        }
    }
}

void CampusWindow::handleTextInput(char32_t unicode) {
    if (mode_ != AppMode::LocationSearch || !searchFocused_) {
        return;
    }
    if (unicode >= 32 && unicode < 127 && searchQuery_.size() < 32) {
        searchQuery_.push_back(static_cast<char>(unicode));
        executeSearch();
    }
}

void CampusWindow::update() {
    if (playbackState_ == PlaybackState::Running) {
        if (stepClock_.getElapsedTime().asSeconds() >= getStepIntervalSec()) {
            advanceTraversalStep();
            stepClock_.restart();
        }
    }
}

sf::FloatRect CampusWindow::getTopBarBounds() const {
    const sf::Vector2f size = window_.getView().getSize();
    return {{0.f, 0.f}, {size.x, layout::TopBarHeight}};
}

sf::FloatRect CampusWindow::getBottomBarBounds() const {
    const sf::Vector2f size = window_.getView().getSize();
    return {{0.f, size.y - layout::BottomBarHeight}, {size.x, layout::BottomBarHeight}};
}

sf::FloatRect CampusWindow::getSidebarBounds() const {
    const sf::Vector2f size = window_.getView().getSize();
    return {
        {0.f, layout::TopBarHeight},
        {layout::SidebarWidth, size.y - layout::TopBarHeight - layout::BottomBarHeight}
    };
}

sf::FloatRect CampusWindow::getInfoPanelBounds() const {
    const sf::Vector2f size = window_.getView().getSize();
    return {
        {size.x - layout::InfoPanelWidth, layout::TopBarHeight},
        {layout::InfoPanelWidth, size.y - layout::TopBarHeight - layout::BottomBarHeight}
    };
}

sf::FloatRect CampusWindow::getWorkspaceBounds() const {
    const sf::Vector2f size = window_.getView().getSize();
    return {
        {layout::SidebarWidth, layout::TopBarHeight},
        {size.x - layout::SidebarWidth - layout::InfoPanelWidth,
         size.y - layout::TopBarHeight - layout::BottomBarHeight}
    };
}

sf::FloatRect CampusWindow::getMapCanvasBounds() const {
    const sf::FloatRect ws = getWorkspaceBounds();
    const float pad = 14.f;
    const float controlsH = (mode_ == AppMode::CampusMap) ? 0.f : 64.f;
    return {
        {ws.position.x + pad, ws.position.y + pad + controlsH},
        {ws.size.x - pad * 2.f, ws.size.y - pad * 2.f - controlsH}
    };
}

void CampusWindow::resetAll() {
    selectedNode_ = 0;
    startVertex_ = 0;
    routeSource_ = 0;
    routeDestination_ = 6;
    routeResult_ = ShortestPathResult{};
    searchQuery_.clear();
    searchResults_.clear();
    searchFocused_ = false;
    searchStatus_ = "Type a location name or ID (0-6) to filter.";
    resetTraversal();
}

void CampusWindow::resetTraversal() {
    playbackState_ = PlaybackState::Idle;
    activeTraversal_ = TraversalResult{};
    currentEventIndex_ = 0;
    activeEdgeFrom_ = -1;
    activeEdgeTo_ = -1;
    traversalNodeStates_.fill(NodeVisualState::Unvisited);
}

void CampusWindow::switchMode(AppMode newMode) {
    if (mode_ == newMode) {
        return;
    }
    mode_ = newMode;
    searchFocused_ = (mode_ == AppMode::LocationSearch);

    if (mode_ == AppMode::BfsTraversal || mode_ == AppMode::DfsTraversal) {
        resetTraversal();
    } else {
        playbackState_ = PlaybackState::Idle;
        activeEdgeFrom_ = -1;
        activeEdgeTo_ = -1;
    }

    if (mode_ == AppMode::ShortestRoute && !routeResult_.found) {
        findShortestRoute();
    }
}

void CampusWindow::startTraversal(bool isBfs) {
    resetTraversal();
    activeTraversal_ = isBfs
        ? GraphAlgorithms::bfs(graph_, startVertex_)
        : GraphAlgorithms::dfs(graph_, startVertex_);

    if (!activeTraversal_.valid || activeTraversal_.events.empty()) {
        return;
    }

    playbackState_ = PlaybackState::Running;
    stepClock_.restart();
    advanceTraversalStep();
}

void CampusWindow::advanceTraversalStep() {
    if (!activeTraversal_.valid || currentEventIndex_ >= activeTraversal_.events.size()) {
        playbackState_ = PlaybackState::Finished;
        activeEdgeFrom_ = -1;
        activeEdgeTo_ = -1;
        return;
    }

    const auto& evt = activeTraversal_.events[currentEventIndex_];
    activeEdgeFrom_ = evt.parent;
    activeEdgeTo_ = evt.vertex;

    switch (evt.type) {
        case TraversalEventType::Discover:
            if (traversalNodeStates_[evt.vertex] == NodeVisualState::Unvisited ||
                traversalNodeStates_[evt.vertex] == NodeVisualState::Default) {
                traversalNodeStates_[evt.vertex] = NodeVisualState::Discovered;
            }
            break;
        case TraversalEventType::Process:
            traversalNodeStates_[evt.vertex] = NodeVisualState::Processing;
            selectedNode_ = evt.vertex;
            break;
        case TraversalEventType::Complete:
            traversalNodeStates_[evt.vertex] = NodeVisualState::Completed;
            break;
    }

    ++currentEventIndex_;
    if (currentEventIndex_ >= activeTraversal_.events.size()) {
        playbackState_ = PlaybackState::Finished;
        activeEdgeFrom_ = -1;
        activeEdgeTo_ = -1;
    }
}

void CampusWindow::findShortestRoute() {
    routeResult_ = GraphAlgorithms::shortestPathBFS(graph_, routeSource_, routeDestination_);
    selectedNode_ = routeSource_;
}

void CampusWindow::executeSearch() {
    if (searchQuery_.empty()) {
        searchResults_.clear();
        searchStatus_ = "Type a location name or ID (0-6) to filter.";
        return;
    }

    searchResults_ = graph_.searchLocations(searchQuery_);
    if (searchResults_.empty()) {
        searchStatus_ = "No match for \"" + searchQuery_ + "\".";
    } else {
        selectedNode_ = searchResults_.front();
        searchStatus_ = std::to_string(searchResults_.size()) + " match(es) — " +
                        graph_.getLocationName(selectedNode_);
    }
}

std::vector<UIButton> CampusWindow::buildTopBarButtons() const {
    const sf::FloatRect top = getTopBarBounds();
    const float btnY = 15.f;
    const float btnH = 36.f;
    return {
        {sf::FloatRect{{top.size.x - 196.f, btnY}, {84.f, btnH}}, "Reset", false, false, colors::Warning},
        {sf::FloatRect{{top.size.x - 102.f, btnY}, {84.f, btnH}}, "Exit", false, false, colors::Danger}
    };
}

std::vector<UIButton> CampusWindow::buildModeControlButtons(sf::FloatRect barArea) const {
    std::vector<UIButton> buttons;
    const float y = barArea.position.y + 9.f;
    const float h = 34.f;

    if (mode_ == AppMode::BfsTraversal || mode_ == AppMode::DfsTraversal) {
        float x = barArea.position.x + 12.f;
        buttons.push_back({sf::FloatRect{{x, y}, {30.f, h}}, "<", false, false, colors::PrimaryAccent});
        x += 220.f;
        buttons.push_back({sf::FloatRect{{x, y}, {30.f, h}}, ">", false, false, colors::PrimaryAccent});
        x += 42.f;

        buttons.push_back({sf::FloatRect{{x, y}, {72.f, h}}, "Start", playbackState_ == PlaybackState::Running, false, colors::Success});
        x += 80.f;

        const bool canPauseResume = (playbackState_ == PlaybackState::Running || playbackState_ == PlaybackState::Paused);
        const std::string pauseLabel = (playbackState_ == PlaybackState::Paused) ? "Resume" : "Pause";
        buttons.push_back({sf::FloatRect{{x, y}, {78.f, h}}, pauseLabel, playbackState_ == PlaybackState::Paused, !canPauseResume, colors::Warning});
        x += 86.f;

        const bool canStep = (playbackState_ != PlaybackState::Finished);
        buttons.push_back({sf::FloatRect{{x, y}, {66.f, h}}, "Step", false, !canStep, colors::PrimaryAccent});
        x += 74.f;

        buttons.push_back({sf::FloatRect{{x, y}, {68.f, h}}, "Reset", false, false, colors::Danger});
        x += 78.f;

        buttons.push_back({sf::FloatRect{{x, y}, {54.f, h}}, getSpeedLabel(), true, false, colors::SecondaryAccent});
    } else if (mode_ == AppMode::ShortestRoute) {
        float x = barArea.position.x + 12.f;
        buttons.push_back({sf::FloatRect{{x, y}, {28.f, h}}, "<", false, false, colors::PrimaryAccent});
        x += 190.f;
        buttons.push_back({sf::FloatRect{{x, y}, {28.f, h}}, ">", false, false, colors::PrimaryAccent});
        x += 38.f;

        buttons.push_back({sf::FloatRect{{x, y}, {28.f, h}}, "<", false, false, colors::SecondaryAccent});
        x += 190.f;
        buttons.push_back({sf::FloatRect{{x, y}, {28.f, h}}, ">", false, false, colors::SecondaryAccent});
        x += 38.f;

        buttons.push_back({sf::FloatRect{{x, y}, {104.f, h}}, "Find Route", true, false, colors::Success});
        x += 112.f;
        buttons.push_back({sf::FloatRect{{x, y}, {70.f, h}}, "Reset", false, false, colors::Warning});
    } else if (mode_ == AppMode::LocationSearch) {
        const float inputW = std::min(340.f, barArea.size.x - 206.f);
        float x = barArea.position.x + 12.f + inputW + 10.f;
        buttons.push_back({sf::FloatRect{{x, y}, {84.f, h}}, "Search", true, false, colors::PrimaryAccent});
        x += 92.f;
        buttons.push_back({sf::FloatRect{{x, y}, {74.f, h}}, "Clear", false, false, colors::Warning});
    }

    return buttons;
}

void CampusWindow::handleMouseClick(sf::Vector2f point) {
    const auto topButtons = buildTopBarButtons();
    if (topButtons[0].contains(point)) {
        resetAll();
        return;
    }
    if (topButtons[1].contains(point)) {
        window_.close();
        return;
    }

    const int sidebarIdx = sidebar_.hitTest(point, getSidebarBounds());
    if (sidebarIdx != -1) {
        switchMode(static_cast<AppMode>(sidebarIdx));
        return;
    }

    const sf::FloatRect ws = getWorkspaceBounds();

    if (mode_ == AppMode::Overview) {
        const float pad = 22.f;
        const float quickY = ws.position.y + 198.f;
        const float btnW = (ws.size.x - pad * 2.f - 36.f) / 4.f;
        const AppMode targets[4] = {
            AppMode::CampusMap, AppMode::BfsTraversal, AppMode::DfsTraversal, AppMode::ShortestRoute
        };
        for (int i = 0; i < 4; ++i) {
            const sf::FloatRect b({ws.position.x + pad + static_cast<float>(i) * (btnW + 12.f), quickY}, {btnW, 42.f});
            if (b.contains(point)) {
                switchMode(targets[i]);
                return;
            }
        }

        const float tableTop = ws.position.y + 298.f;
        for (int i = 0; i < graph_.vertexCount(); ++i) {
            const sf::FloatRect row({ws.position.x + pad + 14.f, tableTop + static_cast<float>(i) * 42.f},
                                    {ws.size.x - pad * 2.f - 28.f, 36.f});
            if (row.contains(point)) {
                selectedNode_ = i;
                switchMode(AppMode::CampusMap);
                return;
            }
        }
        return;
    }

    if (mode_ == AppMode::GraphData) {
        const sf::FloatRect tab1({ws.position.x + 24.f, ws.position.y + 20.f}, {175.f, 38.f});
        const sf::FloatRect tab2({ws.position.x + 210.f, ws.position.y + 20.f}, {175.f, 38.f});
        if (tab1.contains(point)) {
            showMatrixTab_ = true;
            return;
        }
        if (tab2.contains(point)) {
            showMatrixTab_ = false;
            return;
        }
        return;
    }

    if (mode_ == AppMode::AboutProject) {
        return;
    }

    if (mode_ != AppMode::CampusMap) {
        const sf::FloatRect barArea({ws.position.x + 14.f, ws.position.y + 14.f}, {ws.size.x - 28.f, 52.f});
        const auto ctrlButtons = buildModeControlButtons(barArea);

        if (mode_ == AppMode::BfsTraversal || mode_ == AppMode::DfsTraversal) {
            const bool isBfs = (mode_ == AppMode::BfsTraversal);
            if (ctrlButtons[0].contains(point)) {
                startVertex_ = (startVertex_ + 6) % 7;
                resetTraversal();
                selectedNode_ = startVertex_;
                return;
            }
            if (ctrlButtons[1].contains(point)) {
                startVertex_ = (startVertex_ + 1) % 7;
                resetTraversal();
                selectedNode_ = startVertex_;
                return;
            }
            if (ctrlButtons[2].contains(point)) {
                startTraversal(isBfs);
                return;
            }
            if (ctrlButtons[3].contains(point) && !ctrlButtons[3].disabled) {
                if (playbackState_ == PlaybackState::Running) {
                    playbackState_ = PlaybackState::Paused;
                } else if (playbackState_ == PlaybackState::Paused) {
                    playbackState_ = PlaybackState::Running;
                    stepClock_.restart();
                }
                return;
            }
            if (ctrlButtons[4].contains(point) && !ctrlButtons[4].disabled) {
                if (playbackState_ == PlaybackState::Idle) {
                    activeTraversal_ = isBfs
                        ? GraphAlgorithms::bfs(graph_, startVertex_)
                        : GraphAlgorithms::dfs(graph_, startVertex_);
                    playbackState_ = PlaybackState::Paused;
                } else if (playbackState_ == PlaybackState::Running) {
                    playbackState_ = PlaybackState::Paused;
                }
                advanceTraversalStep();
                return;
            }
            if (ctrlButtons[5].contains(point)) {
                resetTraversal();
                return;
            }
            if (ctrlButtons[6].contains(point)) {
                speedMode_ = (speedMode_ + 1) % 3;
                return;
            }
        } else if (mode_ == AppMode::ShortestRoute) {
            if (ctrlButtons[0].contains(point)) {
                routeSource_ = (routeSource_ + 6) % 7;
                findShortestRoute();
                return;
            }
            if (ctrlButtons[1].contains(point)) {
                routeSource_ = (routeSource_ + 1) % 7;
                findShortestRoute();
                return;
            }
            if (ctrlButtons[2].contains(point)) {
                routeDestination_ = (routeDestination_ + 6) % 7;
                findShortestRoute();
                return;
            }
            if (ctrlButtons[3].contains(point)) {
                routeDestination_ = (routeDestination_ + 1) % 7;
                findShortestRoute();
                return;
            }
            if (ctrlButtons[4].contains(point)) {
                findShortestRoute();
                return;
            }
            if (ctrlButtons[5].contains(point)) {
                routeSource_ = 0;
                routeDestination_ = 6;
                routeResult_ = ShortestPathResult{};
                return;
            }
        } else if (mode_ == AppMode::LocationSearch) {
            const float inputW = std::min(340.f, barArea.size.x - 206.f);
            const sf::FloatRect inputBox({barArea.position.x + 12.f, barArea.position.y + 9.f}, {inputW, 34.f});
            searchFocused_ = inputBox.contains(point);
            if (ctrlButtons[0].contains(point)) {
                executeSearch();
                return;
            }
            if (ctrlButtons[1].contains(point)) {
                searchQuery_.clear();
                searchResults_.clear();
                searchStatus_ = "Type a location name or ID (0-6) to filter.";
                return;
            }
        }
    }

    const int clickedNode = mapRenderer_.hitTestNode(point, getMapCanvasBounds());
    if (clickedNode != -1) {
        selectedNode_ = clickedNode;
        if ((mode_ == AppMode::BfsTraversal || mode_ == AppMode::DfsTraversal) &&
            playbackState_ == PlaybackState::Idle) {
            startVertex_ = clickedNode;
        }
    }
}

MapRenderState CampusWindow::buildMapRenderState() const {
    MapRenderState state;
    state.selectedNode = selectedNode_;
    state.hoveredNode = hoveredNode_;
    state.activeEdgeFrom = activeEdgeFrom_;
    state.activeEdgeTo = activeEdgeTo_;

    if (mode_ == AppMode::BfsTraversal || mode_ == AppMode::DfsTraversal) {
        state.highlightNeighbors = false;
        state.nodeStates = traversalNodeStates_;
        if (playbackState_ == PlaybackState::Idle && graph_.isValidVertex(startVertex_)) {
            state.nodeStates[startVertex_] = NodeVisualState::Selected;
        }
        return state;
    }

    if (mode_ == AppMode::ShortestRoute && routeResult_.found) {
        state.highlightNeighbors = false;
        state.nodeStates.fill(NodeVisualState::Unvisited);
        for (int v : routeResult_.path) {
            state.nodeStates[v] = NodeVisualState::ShortestPath;
        }
        state.shortestPath = routeResult_.path;
        return state;
    }

    state.highlightNeighbors = true;
    state.nodeStates.fill(NodeVisualState::Default);
    if (graph_.isValidVertex(selectedNode_)) {
        for (int nbr : graph_.getNeighbors(selectedNode_)) {
            state.nodeStates[nbr] = NodeVisualState::Neighbour;
        }
        state.nodeStates[selectedNode_] = NodeVisualState::Selected;
    }
    return state;
}

InfoPanelData CampusWindow::buildInfoPanelData() const {
    InfoPanelData data;
    data.selectedNode = selectedNode_;

    if (mode_ == AppMode::BfsTraversal || mode_ == AppMode::DfsTraversal) {
        const bool isBfs = (mode_ == AppMode::BfsTraversal);
        data.currentAlgorithm = isBfs ? "Breadth-First Search (BFS)" : "Depth-First Search (DFS)";
        data.frontierLabel = isBfs ? "Queue State (FIFO)" : "Recursion Stack (LIFO)";
        data.sequenceLabel = "Traversal Order";
        data.algorithmInfo = isBfs
            ? "Explores level-by-level via FIFO queue. Time: O(V+E), Space: O(V)."
            : "Explores each branch deeply before backtracking. Time: O(V+E), Space: O(V).";

        if (playbackState_ == PlaybackState::Idle || activeTraversal_.events.empty()) {
            data.traversalProgress = "Ready | Start: " + graph_.getLocationName(startVertex_);
            data.currentOperation = "Click Start or Step to begin.";
        } else {
            const std::size_t idx = std::min(currentEventIndex_, activeTraversal_.events.size()) - 1;
            const auto& evt = activeTraversal_.events[idx];
            data.traversalProgress = "Step " + std::to_string(currentEventIndex_) + " / " +
                                     std::to_string(activeTraversal_.events.size());
            data.currentOperation = evt.description;
            data.sequenceItems = evt.traversalOrder;
            data.frontierItems = evt.frontierSnapshot;
        }
    } else if (mode_ == AppMode::ShortestRoute) {
        data.currentAlgorithm = "Shortest Path (BFS)";
        data.frontierLabel = "";
        data.sequenceLabel = "Shortest Route";
        data.algorithmInfo = "Uniform edge cost (1) means BFS guarantees the fewest-edge route.";
        if (routeResult_.found) {
            data.traversalProgress = std::to_string(routeResult_.edgeCount) + " Edge(s)";
            data.currentOperation = routeResult_.message;
            data.sequenceItems = routeResult_.path;
            data.routeEdgeCount = routeResult_.edgeCount;
        } else {
            data.traversalProgress = "Select Endpoints";
            data.currentOperation = "Pick source and destination, then click Find Route.";
        }
    } else if (mode_ == AppMode::LocationSearch) {
        data.currentAlgorithm = "Location Search";
        data.frontierLabel = "";
        data.sequenceLabel = "Matching IDs";
        data.traversalProgress = std::to_string(searchResults_.size()) + " Match(es)";
        data.currentOperation = searchStatus_;
        data.sequenceItems = searchResults_;
        data.algorithmInfo = "Case-insensitive substring matching and direct numeric ID lookup (0-6).";
    } else {
        data.currentAlgorithm = "Graph Inspection";
        data.frontierLabel = "";
        data.sequenceLabel = "Direct Neighbours";
        if (graph_.isValidVertex(selectedNode_)) {
            data.sequenceItems = graph_.getNeighbors(selectedNode_);
            data.traversalProgress = "Inspecting ID " + std::to_string(selectedNode_);
            data.currentOperation = "Showing neighbours of " + graph_.getLocationName(selectedNode_) + ".";
        }
        data.algorithmInfo = "Undirected, unweighted 7-vertex campus graph with 8 unique connections.";
    }

    return data;
}

void CampusWindow::render() {
    window_.clear(colors::BackgroundMain);
    if (!fontLoaded_) {
        window_.display();
        return;
    }

    const auto topButtons = buildTopBarButtons();
    drawTopBar(topButtons);
    sidebar_.render(window_, regularFont_, boldFont_, getSidebarBounds(), mode_, mousePos_);
    infoPanel_.render(window_, regularFont_, boldFont_, graph_, getInfoPanelBounds(), buildInfoPanelData());
    drawBottomBar();

    const sf::FloatRect ws = getWorkspaceBounds();
    if (mode_ == AppMode::Overview) {
        drawOverviewView(ws);
    } else if (mode_ == AppMode::GraphData) {
        drawGraphDataView(ws);
    } else if (mode_ == AppMode::AboutProject) {
        drawAboutView(ws);
    } else {
        if (mode_ != AppMode::CampusMap) {
            const sf::FloatRect barArea({ws.position.x + 14.f, ws.position.y + 14.f}, {ws.size.x - 28.f, 52.f});
            drawModeControlsBar(barArea);
        }
        const sf::FloatRect mapArea = getMapCanvasBounds();
        mapRenderer_.render(window_, regularFont_, boldFont_, graph_, mapArea, buildMapRenderState());

        if (mode_ == AppMode::ShortestRoute && routeResult_.found) {
            std::ostringstream oss;
            for (std::size_t i = 0; i < routeResult_.path.size(); ++i) {
                if (i > 0) {
                    oss << "  ->  ";
                }
                oss << graph_.getLocationName(routeResult_.path[i]);
            }
            oss << "   (" << routeResult_.edgeCount << " edges)";
            drawBadge(window_, boldFont_, {mapArea.position.x + 16.f, mapArea.position.y + 14.f},
                      oss.str(), sf::Color(14, 48, 36, 235), colors::Success, 12);
        }
    }

    window_.display();
}

void CampusWindow::drawTopBar(const std::vector<UIButton>& topButtons) {
    const sf::FloatRect top = getTopBarBounds();
    drawPanel(window_, top, colors::BackgroundSecondary, colors::Border, 1.f);

    // Brand monogram pill
    drawRoundedPanel(window_, {{18.f, 15.f}, {36.f, 36.f}}, 10.f,
                     sf::Color(56, 189, 248, 32),
                     sf::Color(56, 189, 248, 150), 1.2f);
    sf::Text logo(boldFont_, "CN", 14);
    logo.setFillColor(colors::PrimaryAccent);
    logo.setPosition({26.f, 24.f});
    window_.draw(logo);

    sf::Text title(boldFont_, "CAMPUS NAV", 18);
    title.setFillColor(colors::TextMain);
    title.setPosition({66.f, 13.f});
    window_.draw(title);

    sf::Text subtitle(regularFont_, "Smart Campus Explorer  |  Graph Theory & DSA-I", 12);
    subtitle.setFillColor(colors::TextMuted);
    subtitle.setPosition({66.f, 36.f});
    window_.draw(subtitle);

    drawBadge(window_, boldFont_, {top.size.x - 378.f, 19.f},
              "Connected  |  7V / 8E",
              sf::Color(14, 48, 36), colors::Success, 12);

    for (const auto& btn : topButtons) {
        drawButton(window_, boldFont_, btn, mousePos_, 13);
    }
}

void CampusWindow::drawBottomBar() {
    const sf::FloatRect bar = getBottomBarBounds();
    drawPanel(window_, bar, colors::BackgroundSecondary, colors::Border, 1.f);

    std::string status = "Idle";
    if (playbackState_ == PlaybackState::Running) {
        status = "Running";
    } else if (playbackState_ == PlaybackState::Paused) {
        status = "Paused";
    } else if (playbackState_ == PlaybackState::Finished) {
        status = "Completed";
    }

    std::ostringstream oss;
    oss << "Vertices: " << graph_.vertexCount()
        << "   |   Edges: " << graph_.edgeCount()
        << "   |   Undirected, Unweighted"
        << "   |   Start: " << startVertex_ << " (" << graph_.getLocationName(startVertex_) << ")"
        << "   |   Status: " << status
        << "   |   O(V + E) Time, O(V) Space";

    sf::Text text(regularFont_, oss.str(), 12);
    text.setFillColor(colors::TextMuted);
    text.setPosition({20.f, bar.position.y + 12.f});
    window_.draw(text);
}

void CampusWindow::drawModeControlsBar(sf::FloatRect barArea) {
    drawShadowedCard(window_, barArea, layout::CardRadius, colors::Panel, colors::Border, 1.f);
    const auto buttons = buildModeControlButtons(barArea);

    if (mode_ == AppMode::BfsTraversal || mode_ == AppMode::DfsTraversal) {
        drawButton(window_, boldFont_, buttons[0], mousePos_, 14);
        const std::string startStr = "[" + std::to_string(startVertex_) + "] " + graph_.getLocationName(startVertex_);
        sf::Text startText(boldFont_, startStr, 13);
        startText.setFillColor(colors::TextMain);
        startText.setPosition({barArea.position.x + 52.f, barArea.position.y + 18.f});
        window_.draw(startText);
        for (std::size_t i = 1; i < buttons.size(); ++i) {
            drawButton(window_, boldFont_, buttons[i], mousePos_, 12);
        }
    } else if (mode_ == AppMode::ShortestRoute) {
        drawButton(window_, boldFont_, buttons[0], mousePos_, 14);
        sf::Text srcText(boldFont_, "From: " + graph_.getLocationName(routeSource_), 12);
        srcText.setFillColor(colors::PrimaryAccent);
        srcText.setPosition({barArea.position.x + 48.f, barArea.position.y + 18.f});
        window_.draw(srcText);
        drawButton(window_, boldFont_, buttons[1], mousePos_, 14);

        drawButton(window_, boldFont_, buttons[2], mousePos_, 14);
        sf::Text dstText(boldFont_, "To: " + graph_.getLocationName(routeDestination_), 12);
        dstText.setFillColor(colors::SecondaryAccent);
        dstText.setPosition({barArea.position.x + 276.f, barArea.position.y + 18.f});
        window_.draw(dstText);

        for (std::size_t i = 3; i < buttons.size(); ++i) {
            drawButton(window_, boldFont_, buttons[i], mousePos_, 12);
        }
    } else if (mode_ == AppMode::LocationSearch) {
        const float inputW = std::min(340.f, barArea.size.x - 206.f);
        const sf::FloatRect inputBox({barArea.position.x + 12.f, barArea.position.y + 9.f}, {inputW, 34.f});
        drawRoundedPanel(window_, inputBox, layout::ButtonRadius, colors::BackgroundMain,
                         searchFocused_ ? colors::PrimaryAccent : colors::BorderStrong, 1.3f);

        const std::string displayStr = searchQuery_.empty()
            ? "Search by name or ID (e.g. Library, 4)..."
            : searchQuery_ + (searchFocused_ ? "|" : "");
        sf::Text inputText(regularFont_, displayStr, 13);
        inputText.setFillColor(searchQuery_.empty() ? colors::TextMuted : colors::TextMain);
        inputText.setPosition({inputBox.position.x + 12.f, inputBox.position.y + 8.f});
        window_.draw(inputText);

        for (const auto& btn : buttons) {
            drawButton(window_, boldFont_, btn, mousePos_, 13);
        }
    }
}

void CampusWindow::drawOverviewView(sf::FloatRect area) {
    const float pad = 22.f;
    float y = area.position.y + 20.f;

    sf::Text heading(boldFont_, "Campus Navigation Dashboard", 22);
    heading.setFillColor(colors::TextMain);
    heading.setPosition({area.position.x + pad, y});
    window_.draw(heading);
    y += 30.f;

    sf::Text sub(regularFont_, "Interactive graph theory & shortest-path explorer for a 7-location college campus.", 13);
    sub.setFillColor(colors::TextMuted);
    sub.setPosition({area.position.x + pad, y});
    window_.draw(sub);
    y += 34.f;

    // 4 Shadowed KPI cards with top accent bar
    const float cardW = (area.size.x - pad * 2.f - 36.f) / 4.f;
    const struct {
        const char* title;
        const char* value;
        sf::Color accent;
    } stats[4] = {
        {"VERTICES", "7 Locations", colors::PrimaryAccent},
        {"EDGES", "8 Walkways", colors::SecondaryAccent},
        {"GRAPH MODEL", "Undirected", colors::Warning},
        {"CONNECTIVITY", "Connected", colors::Success}
    };

    for (int i = 0; i < 4; ++i) {
        const sf::FloatRect card({area.position.x + pad + static_cast<float>(i) * (cardW + 12.f), y}, {cardW, 84.f});
        drawShadowedCard(window_, card, layout::CardRadius, colors::Panel, colors::Border, 1.f);
        drawRoundedPanel(window_, {{card.position.x + 14.f, card.position.y + 10.f}, {32.f, 3.5f}},
                         2.f, stats[i].accent, sf::Color::Transparent, 0.f);

        sf::Text t(boldFont_, stats[i].title, 11);
        t.setFillColor(colors::TextMuted);
        t.setPosition({card.position.x + 14.f, card.position.y + 22.f});
        window_.draw(t);

        sf::Text v(boldFont_, stats[i].value, 18);
        v.setFillColor(colors::TextMain);
        v.setPosition({card.position.x + 14.f, card.position.y + 44.f});
        window_.draw(v);
    }

    y += 114.f;

    // Quick launch action buttons
    const struct {
        const char* label;
        sf::Color accent;
    } quickBtns[4] = {
        {"Explore Map", colors::PrimaryAccent},
        {"Visualize BFS", colors::Success},
        {"Visualize DFS", colors::SecondaryAccent},
        {"Shortest Route", colors::Warning}
    };
    for (int i = 0; i < 4; ++i) {
        const UIButton btn{sf::FloatRect{{area.position.x + pad + static_cast<float>(i) * (cardW + 12.f), y},
                           {cardW, 42.f}}, quickBtns[i].label, true, false, quickBtns[i].accent};
        drawButton(window_, boldFont_, btn, mousePos_, 13);
    }

    y += 66.f;

    // Directory Card
    const sf::FloatRect dirCard({area.position.x + pad, y},
                                {area.size.x - pad * 2.f, area.position.y + area.size.y - y - 16.f});
    drawShadowedCard(window_, dirCard, layout::CardRadius, colors::Panel, colors::Border, 1.f);

    sf::Text dirHeader(boldFont_, "CAMPUS LOCATIONS DIRECTORY  (Click a location to inspect on map)", 11);
    dirHeader.setFillColor(colors::TextMuted);
    dirHeader.setPosition({dirCard.position.x + 16.f, dirCard.position.y + 14.f});
    window_.draw(dirHeader);

    float rowY = dirCard.position.y + 38.f;
    for (const auto& loc : graph_.getLocations()) {
        const sf::FloatRect row({dirCard.position.x + 14.f, rowY}, {dirCard.size.x - 28.f, 36.f});
        const bool hovered = row.contains(mousePos_);
        drawRoundedPanel(window_, row, 8.f,
                         hovered ? colors::PanelElevated : colors::BackgroundSecondary,
                         hovered ? sf::Color(56, 189, 248, 130) : colors::Border, 1.f);

        drawChip(window_, boldFont_, {row.position.x + 10.f, row.position.y + 6.f},
                 "ID " + std::to_string(loc.id),
                 sf::Color(56, 189, 248, 25), sf::Color(56, 189, 248, 80), colors::PrimaryAccent, 11);

        sf::Text nameTxt(hovered ? boldFont_ : regularFont_, loc.name, 13);
        nameTxt.setFillColor(colors::TextMain);
        nameTxt.setPosition({row.position.x + 74.f, row.position.y + 9.f});
        window_.draw(nameTxt);

        sf::Text degTxt(regularFont_, "Degree: " + std::to_string(graph_.getDegree(loc.id)), 12);
        degTxt.setFillColor(colors::TextMuted);
        degTxt.setPosition({row.position.x + row.size.x - 86.f, row.position.y + 10.f});
        window_.draw(degTxt);

        rowY += 42.f;
    }
}

void CampusWindow::drawGraphDataView(sf::FloatRect area) {
    const UIButton tab1{sf::FloatRect{{area.position.x + 24.f, area.position.y + 20.f}, {175.f, 38.f}},
                        "Adjacency Matrix", showMatrixTab_, false, colors::PrimaryAccent};
    const UIButton tab2{sf::FloatRect{{area.position.x + 210.f, area.position.y + 20.f}, {175.f, 38.f}},
                        "Adjacency List", !showMatrixTab_, false, colors::SecondaryAccent};
    drawButton(window_, boldFont_, tab1, mousePos_, 13);
    drawButton(window_, boldFont_, tab2, mousePos_, 13);

    const sf::FloatRect card({area.position.x + 24.f, area.position.y + 72.f},
                             {area.size.x - 48.f, area.size.y - 96.f});
    drawShadowedCard(window_, card, layout::CardRadius, colors::Panel, colors::Border, 1.f);

    if (showMatrixTab_) {
        sf::Text title(boldFont_, "7 x 7 Adjacency Matrix (Symmetric, Zero Diagonal)", 16);
        title.setFillColor(colors::TextMain);
        title.setPosition({card.position.x + 22.f, card.position.y + 20.f});
        window_.draw(title);

        const auto& matrix = graph_.getAdjacencyMatrix();
        const float startX = card.position.x + 216.f;
        const float startY = card.position.y + 76.f;
        const float cellSize = 48.f;

        for (int j = 0; j < 7; ++j) {
            sf::Text colHdr(boldFont_, std::to_string(j), 13);
            colHdr.setFillColor(colors::PrimaryAccent);
            colHdr.setPosition({startX + static_cast<float>(j) * cellSize + 18.f, startY - 28.f});
            window_.draw(colHdr);
        }

        for (int i = 0; i < 7; ++i) {
            const float rowY = startY + static_cast<float>(i) * cellSize;
            sf::Text rowHdr(regularFont_, std::to_string(i) + "  " + graph_.getLocationName(i), 13);
            rowHdr.setFillColor(colors::TextSecondary);
            rowHdr.setPosition({card.position.x + 22.f, rowY + 14.f});
            window_.draw(rowHdr);

            for (int j = 0; j < 7; ++j) {
                const sf::FloatRect cell({startX + static_cast<float>(j) * cellSize, rowY},
                                         {cellSize - 6.f, cellSize - 6.f});
                const bool hasEdge = matrix[i][j] == 1;
                drawRoundedPanel(window_, cell, 8.f,
                                 hasEdge ? sf::Color(14, 52, 76) : colors::BackgroundSecondary,
                                 hasEdge ? sf::Color(56, 189, 248, 140) : colors::Border, 1.f);

                sf::Text val(hasEdge ? boldFont_ : regularFont_, std::to_string(matrix[i][j]), 14);
                val.setFillColor(hasEdge ? colors::PrimaryAccent : colors::TextMuted);
                val.setPosition({cell.position.x + 16.f, cell.position.y + 12.f});
                window_.draw(val);
            }
        }
    } else {
        sf::Text title(boldFont_, "Adjacency List Representation (Ascending Neighbour Order)", 16);
        title.setFillColor(colors::TextMain);
        title.setPosition({card.position.x + 22.f, card.position.y + 20.f});
        window_.draw(title);

        const auto& adjList = graph_.getAdjacencyList();
        float y = card.position.y + 66.f;
        for (int i = 0; i < 7; ++i) {
            const sf::FloatRect row({card.position.x + 22.f, y}, {card.size.x - 44.f, 44.f});
            drawRoundedPanel(window_, row, 8.f, colors::BackgroundSecondary, colors::Border, 1.f);

            sf::Text left(boldFont_, std::to_string(i) + "  " + graph_.getLocationName(i), 13);
            left.setFillColor(colors::TextMain);
            left.setPosition({row.position.x + 14.f, row.position.y + 13.f});
            window_.draw(left);

            float chipX = row.position.x + 220.f;
            for (int nbr : adjList[i]) {
                const float w = drawChip(window_, regularFont_, {chipX, row.position.y + 9.f},
                                         std::to_string(nbr) + " | " + graph_.getLocationName(nbr),
                                         sf::Color(167, 139, 250, 22),
                                         sf::Color(167, 139, 250, 85),
                                         colors::SecondaryAccent, 11);
                chipX += w + 8.f;
            }

            y += 52.f;
        }
    }
}

void CampusWindow::drawAboutView(sf::FloatRect area) {
    const sf::FloatRect card({area.position.x + 24.f, area.position.y + 20.f},
                             {area.size.x - 48.f, area.size.y - 40.f});
    drawShadowedCard(window_, card, layout::CardRadius, colors::Panel, colors::Border, 1.f);

    const float textW = card.size.x - 52.f;
    float y = card.position.y + 26.f;

    sf::Text title(boldFont_, "About CAMPUS NAV (DSA-I Case Study)", 20);
    title.setFillColor(colors::PrimaryAccent);
    title.setPosition({card.position.x + 26.f, y});
    window_.draw(title);
    y += 38.f;

    const std::string bodyText =
        "CAMPUS NAV models a 7-location college campus as an undirected, unweighted graph with 8 unique connections. "
        "Both an Adjacency Matrix (O(V^2) space, O(1) edge lookup) and an Adjacency List (O(V + E) space) are generated "
        "from a single authoritative dataset.\n\n"
        "Algorithms Implemented:\n"
        "• Breadth-First Search (BFS): Uses a FIFO queue and visited array to explore vertices level by level in O(V + E) time.\n"
        "• Depth-First Search (DFS): Uses recursion and ascending neighbour order to explore branches deeply before backtracking in O(V + E) time.\n"
        "• Shortest Path via BFS: Because every campus connection is unweighted (cost = 1), the first time BFS reaches a destination "
        "is guaranteed to be along a path with the minimum number of edges. Parent pointers reconstruct the route in O(V) space.\n\n"
        "Architecture:\n"
        "All graph data structures and traversal algorithms are completely decoupled from SFML 3.1.0 rendering and are independently "
        "verified using automated C++ unit tests.";

    sf::Text body(regularFont_, wrapText(bodyText, regularFont_, 14, textW), 14);
    body.setFillColor(colors::TextSecondary);
    body.setLineSpacing(1.4f);
    body.setPosition({card.position.x + 26.f, y});
    window_.draw(body);
}

} // namespace campus::ui
