#include "ui/MapRenderer.hpp"
#include "ui/UIComponents.hpp"

#include <algorithm>
#include <cmath>

namespace campus::ui {

namespace {

bool isEdgeOnPath(int u, int v, const std::vector<int>& path) {
    if (path.size() < 2) {
        return false;
    }
    for (std::size_t i = 0; i + 1 < path.size(); ++i) {
        if ((path[i] == u && path[i + 1] == v) || (path[i] == v && path[i + 1] == u)) {
            return true;
        }
    }
    return false;
}

void drawThickLine(sf::RenderTarget& target, sf::Vector2f a, sf::Vector2f b, float thickness, sf::Color color) {
    const sf::Vector2f delta = b - a;
    const float length = std::hypot(delta.x, delta.y);
    if (length < 0.001f) {
        return;
    }

    const float angleDeg = std::atan2(delta.y, delta.x) * 180.f / 3.14159265f;
    sf::RectangleShape line({length, thickness});
    line.setOrigin({0.f, thickness * 0.5f});
    line.setPosition(a);
    line.setRotation(sf::degrees(angleDeg));
    line.setFillColor(color);
    target.draw(line);
}

void getNodeColors(NodeVisualState state, sf::Color& fill, sf::Color& outline) {
    switch (state) {
        case NodeVisualState::Discovered:
            fill = sf::Color(48, 36, 16);
            outline = colors::Warning;
            break;
        case NodeVisualState::Processing:
            fill = sf::Color(12, 50, 74);
            outline = colors::PrimaryAccent;
            break;
        case NodeVisualState::Completed:
            fill = sf::Color(14, 48, 36);
            outline = colors::Success;
            break;
        case NodeVisualState::Selected:
            fill = sf::Color(40, 26, 72);
            outline = colors::SecondaryAccent;
            break;
        case NodeVisualState::Neighbour:
            fill = sf::Color(14, 44, 66);
            outline = colors::PrimaryAccent;
            break;
        case NodeVisualState::ShortestPath:
            fill = sf::Color(14, 48, 36);
            outline = colors::Success;
            break;
        case NodeVisualState::Unvisited:
        case NodeVisualState::Default:
        default:
            fill = colors::PanelElevated;
            outline = sf::Color(86, 102, 132);
            break;
    }
}

} // namespace

sf::Vector2f MapRenderer::getNodePosition(int id, sf::FloatRect canvasBounds) const {
    const auto& normalized = getNormalizedNodePositions();
    const float padX = 82.f;
    const float padTop = 58.f;
    const float padBottom = 86.f;

    const float usableW = std::max(100.f, canvasBounds.size.x - padX * 2.f);
    const float usableH = std::max(100.f, canvasBounds.size.y - padTop - padBottom);

    return {
        canvasBounds.position.x + padX + normalized[id].x * usableW,
        canvasBounds.position.y + padTop + normalized[id].y * usableH
    };
}

int MapRenderer::hitTestNode(sf::Vector2f point, sf::FloatRect canvasBounds) const {
    const float hitRadius = layout::NodeRadius + 8.f;
    for (int id = 0; id < 7; ++id) {
        const sf::Vector2f pos = getNodePosition(id, canvasBounds);
        if (std::hypot(point.x - pos.x, point.y - pos.y) <= hitRadius) {
            return id;
        }
    }
    return -1;
}

void MapRenderer::render(sf::RenderTarget& target,
                         const sf::Font& regularFont,
                         const sf::Font& boldFont,
                         const CampusGraph& graph,
                         sf::FloatRect canvasBounds,
                         const MapRenderState& state) const {
    drawShadowedCard(target, canvasBounds, layout::CardRadius,
                     colors::BackgroundSecondary, colors::Border, 1.f);

    // Subtle architectural grid lines for spatial depth.
    const float gridStep = 48.f;
    const sf::Color gridLineCol(255, 255, 255, 8);
    for (float x = canvasBounds.position.x + gridStep; x < canvasBounds.position.x + canvasBounds.size.x - 8.f; x += gridStep) {
        sf::RectangleShape vLine({1.f, canvasBounds.size.y - 16.f});
        vLine.setPosition({x, canvasBounds.position.y + 8.f});
        vLine.setFillColor(gridLineCol);
        target.draw(vLine);
    }
    for (float y = canvasBounds.position.y + gridStep; y < canvasBounds.position.y + canvasBounds.size.y - 8.f; y += gridStep) {
        sf::RectangleShape hLine({canvasBounds.size.x - 16.f, 1.f});
        hLine.setPosition({canvasBounds.position.x + 8.f, y});
        hLine.setFillColor(gridLineCol);
        target.draw(hLine);
    }

    // Draw edges with subtle glow for active/shortest paths.
    for (const auto& edge : graph.getEdges()) {
        const sf::Vector2f posA = getNodePosition(edge.from, canvasBounds);
        const sf::Vector2f posB = getNodePosition(edge.to, canvasBounds);

        sf::Color edgeColor = colors::EdgeDefault;
        float thickness = 2.6f;
        bool emitGlow = false;

        const bool onShortest = isEdgeOnPath(edge.from, edge.to, state.shortestPath);
        const bool isActiveTraversal =
            (state.activeEdgeFrom == edge.from && state.activeEdgeTo == edge.to) ||
            (state.activeEdgeFrom == edge.to && state.activeEdgeTo == edge.from);
        const bool isIncidentToSelected =
            state.highlightNeighbors && state.selectedNode != -1 &&
            (edge.from == state.selectedNode || edge.to == state.selectedNode);

        if (onShortest) {
            edgeColor = colors::Success;
            thickness = 4.8f;
            emitGlow = true;
        } else if (isActiveTraversal) {
            edgeColor = colors::Warning;
            thickness = 4.2f;
            emitGlow = true;
        } else if (isIncidentToSelected) {
            edgeColor = colors::PrimaryAccent;
            thickness = 3.5f;
            emitGlow = true;
        }

        if (emitGlow) {
            drawThickLine(target, posA, posB, thickness + 7.f,
                          sf::Color(edgeColor.r, edgeColor.g, edgeColor.b, 38));
        }
        drawThickLine(target, posA, posB, thickness, edgeColor);
    }

    // Draw campus vertices and floating pill labels.
    for (const auto& loc : graph.getLocations()) {
        const sf::Vector2f pos = getNodePosition(loc.id, canvasBounds);
        sf::Color fill;
        sf::Color outline;
        getNodeColors(state.nodeStates[loc.id], fill, outline);

        const bool isHighlighted =
            loc.id == state.selectedNode ||
            loc.id == state.hoveredNode ||
            state.nodeStates[loc.id] == NodeVisualState::Processing ||
            state.nodeStates[loc.id] == NodeVisualState::ShortestPath;

        // Soft drop shadow under node
        sf::CircleShape shadow(layout::NodeRadius + 1.f);
        shadow.setOrigin({layout::NodeRadius + 1.f, layout::NodeRadius + 1.f});
        shadow.setPosition({pos.x, pos.y + 4.f});
        shadow.setFillColor(colors::Shadow);
        target.draw(shadow);

        if (isHighlighted) {
            sf::CircleShape halo(layout::NodeRadius + 9.f);
            halo.setOrigin({layout::NodeRadius + 9.f, layout::NodeRadius + 9.f});
            halo.setPosition(pos);
            halo.setFillColor(sf::Color(outline.r, outline.g, outline.b, 34));
            target.draw(halo);
        }

        sf::CircleShape circle(layout::NodeRadius);
        circle.setOrigin({layout::NodeRadius, layout::NodeRadius});
        circle.setPosition(pos);
        circle.setFillColor(fill);
        circle.setOutlineColor(outline);
        circle.setOutlineThickness(isHighlighted ? 3.f : 2.f);
        target.draw(circle);

        // Crisp bold node ID
        sf::Text idText(boldFont, std::to_string(loc.id), 17);
        idText.setFillColor(colors::TextMain);
        const sf::FloatRect idBounds = idText.getLocalBounds();
        idText.setPosition({
            pos.x - idBounds.size.x * 0.5f - idBounds.position.x,
            pos.y - idBounds.size.y * 0.5f - idBounds.position.y
        });
        target.draw(idText);

        // Rounded capsule label below node
        const bool activeLabel = isHighlighted || state.nodeStates[loc.id] == NodeVisualState::Neighbour;
        sf::Text nameText(activeLabel ? boldFont : regularFont, loc.name, 12);
        nameText.setFillColor(activeLabel ? colors::TextMain : colors::TextSecondary);
        const sf::FloatRect nameBounds = nameText.getLocalBounds();
        const float pillPadX = 12.f;
        const float pillW = nameBounds.size.x + pillPadX * 2.f;
        const float pillH = 24.f;
        const sf::Vector2f pillPos{pos.x - pillW * 0.5f, pos.y + layout::NodeRadius + 10.f};

        drawRoundedPanel(target, {pillPos, {pillW, pillH}}, pillH * 0.5f,
                         sf::Color(11, 16, 30, 232),
                         activeLabel ? sf::Color(outline.r, outline.g, outline.b, 140) : colors::Border,
                         1.f);
        nameText.setPosition({
            pillPos.x + (pillW - nameBounds.size.x) * 0.5f - nameBounds.position.x,
            pillPos.y + (pillH - nameBounds.size.y) * 0.5f - nameBounds.position.y
        });
        target.draw(nameText);
    }

    // Floating rounded legend bar at bottom-left of canvas.
    const struct {
        const char* label;
        sf::Color color;
    } legendItems[] = {
        {"Unvisited", sf::Color(86, 102, 132)},
        {"Discovered", colors::Warning},
        {"Processing", colors::PrimaryAccent},
        {"Completed / Path", colors::Success},
        {"Selected", colors::SecondaryAccent}
    };

    float totalLegendW = 18.f;
    for (const auto& item : legendItems) {
        sf::Text probe(regularFont, item.label, 11);
        totalLegendW += probe.getLocalBounds().size.x + 34.f;
    }

    const sf::FloatRect legendBox(
        {canvasBounds.position.x + 16.f, canvasBounds.position.y + canvasBounds.size.y - 42.f},
        {totalLegendW, 28.f}
    );
    drawRoundedPanel(target, legendBox, 14.f, sf::Color(9, 13, 24, 215), colors::Border, 1.f);

    float lx = legendBox.position.x + 14.f;
    const float ly = legendBox.position.y + 7.f;
    for (const auto& item : legendItems) {
        sf::CircleShape swatch(4.5f);
        swatch.setPosition({lx, ly + 2.f});
        swatch.setFillColor(item.color);
        target.draw(swatch);

        sf::Text text(regularFont, item.label, 11);
        text.setFillColor(colors::TextMuted);
        text.setPosition({lx + 13.f, ly - 1.f});
        target.draw(text);

        lx += text.getLocalBounds().size.x + 32.f;
    }
}

} // namespace campus::ui
