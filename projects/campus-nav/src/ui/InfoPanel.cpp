#include "ui/InfoPanel.hpp"
#include "ui/UIComponents.hpp"

#include <sstream>

namespace campus::ui {

namespace {

std::string joinIdsWithNames(const CampusGraph& graph, const std::vector<int>& ids, const std::string& sep) {
    if (ids.empty()) {
        return "Empty";
    }
    std::ostringstream oss;
    for (std::size_t i = 0; i < ids.size(); ++i) {
        if (i > 0) {
            oss << sep;
        }
        oss << ids[i] << " (" << graph.getLocationName(ids[i]) << ")";
    }
    return oss.str();
}

float drawChipRow(sf::RenderTarget& target,
                  const sf::Font& font,
                  sf::Vector2f origin,
                  float maxWidth,
                  const std::vector<std::string>& labels,
                  sf::Color bgColor,
                  sf::Color outlineColor,
                  sf::Color textColor) {
    if (labels.empty()) {
        drawChip(target, font, origin, "Empty", colors::BackgroundSecondary, colors::Border, colors::TextMuted, 11);
        return 26.f;
    }

    float x = origin.x;
    float y = origin.y;
    const float rowH = 26.f;
    const float gap = 6.f;

    for (const auto& text : labels) {
        sf::Text probe(font, text, 11);
        const float estW = probe.getLocalBounds().size.x + 20.f;
        if (x > origin.x && x + estW > origin.x + maxWidth) {
            x = origin.x;
            y += rowH + 4.f;
        }
        const float w = drawChip(target, font, {x, y}, text, bgColor, outlineColor, textColor, 11);
        x += w + gap;
    }

    return (y - origin.y) + rowH;
}

} // namespace

void InfoPanel::render(sf::RenderTarget& target,
                       const sf::Font& regularFont,
                       const sf::Font& boldFont,
                       const CampusGraph& graph,
                       sf::FloatRect bounds,
                       const InfoPanelData& data) const {
    drawPanel(target, bounds, colors::BackgroundSecondary, colors::Border, 1.f);

    const float pad = 16.f;
    const float cardW = bounds.size.x - pad * 2.f;
    float y = bounds.position.y + 14.f;

    // Section 1: Selected Campus Location Card
    const sf::FloatRect locCard({bounds.position.x + pad, y}, {cardW, 258.f});
    drawShadowedCard(target, locCard, layout::CardRadius, colors::Panel, colors::Border, 1.f);

    sf::Text sec1Title(boldFont, "LOCATION INSPECTOR", 11);
    sec1Title.setFillColor(colors::PrimaryAccent);
    sec1Title.setPosition({locCard.position.x + 16.f, locCard.position.y + 14.f});
    target.draw(sec1Title);

    float cy = locCard.position.y + 38.f;
    const float innerW = cardW - 32.f;

    if (graph.isValidVertex(data.selectedNode)) {
        const std::string& name = graph.getLocationName(data.selectedNode);
        const auto& neighbors = graph.getNeighbors(data.selectedNode);

        sf::Text nameText(boldFont, name, 17);
        nameText.setFillColor(colors::TextMain);
        nameText.setPosition({locCard.position.x + 16.f, cy});
        target.draw(nameText);
        cy += 28.f;

        // Metadata pills: ID and Degree
        const float idW = drawChip(target, boldFont, {locCard.position.x + 16.f, cy},
                                   "ID: " + std::to_string(data.selectedNode),
                                   sf::Color(56, 189, 248, 25),
                                   sf::Color(56, 189, 248, 90),
                                   colors::PrimaryAccent, 11);
        drawChip(target, boldFont, {locCard.position.x + 24.f + idW, cy},
                 "Degree: " + std::to_string(graph.getDegree(data.selectedNode)),
                 sf::Color(167, 139, 250, 25),
                 sf::Color(167, 139, 250, 90),
                 colors::SecondaryAccent, 11);
        cy += 34.f;

        sf::Text nbrHeader(boldFont, "Direct Neighbours (" + std::to_string(neighbors.size()) + ")", 12);
        nbrHeader.setFillColor(colors::TextSecondary);
        nbrHeader.setPosition({locCard.position.x + 16.f, cy});
        target.draw(nbrHeader);
        cy += 22.f;

        std::vector<std::string> nbrLabels;
        nbrLabels.reserve(neighbors.size());
        for (int n : neighbors) {
            nbrLabels.push_back(std::to_string(n) + ": " + graph.getLocationName(n));
        }
        const float usedH = drawChipRow(target, regularFont, {locCard.position.x + 16.f, cy}, innerW,
                                        nbrLabels, colors::PanelElevated, colors::BorderStrong, colors::TextMain);
        cy += usedH + 12.f;

        std::ostringstream edgeStream;
        edgeStream << "Edges: ";
        for (std::size_t i = 0; i < neighbors.size(); ++i) {
            if (i > 0) {
                edgeStream << "  |  ";
            }
            edgeStream << "{" << data.selectedNode << ", " << neighbors[i] << "}";
        }
        sf::Text edgeText(regularFont, wrapText(edgeStream.str(), regularFont, 11, innerW), 11);
        edgeText.setFillColor(colors::TextMuted);
        edgeText.setPosition({locCard.position.x + 16.f, cy});
        target.draw(edgeText);
    } else {
        sf::Text emptyMsg(regularFont, "No location selected.\nClick any node on the campus map.", 13);
        emptyMsg.setFillColor(colors::TextMuted);
        emptyMsg.setPosition({locCard.position.x + 16.f, cy});
        target.draw(emptyMsg);
    }

    y += locCard.size.y + 14.f;

    // Section 2: Algorithm & Traversal Card
    const float algoH = std::max(240.f, bounds.position.y + bounds.size.y - y - 14.f);
    const sf::FloatRect algoCard({bounds.position.x + pad, y}, {cardW, algoH});
    drawShadowedCard(target, algoCard, layout::CardRadius, colors::Panel, colors::Border, 1.f);

    sf::Text sec2Title(boldFont, "ALGORITHM INSPECTOR", 11);
    sec2Title.setFillColor(colors::SecondaryAccent);
    sec2Title.setPosition({algoCard.position.x + 16.f, algoCard.position.y + 14.f});
    target.draw(sec2Title);

    float ay = algoCard.position.y + 38.f;

    sf::Text algoName(boldFont, data.currentAlgorithm, 15);
    algoName.setFillColor(colors::TextMain);
    algoName.setPosition({algoCard.position.x + 16.f, ay});
    target.draw(algoName);
    ay += 24.f;

    drawBadge(target, boldFont, {algoCard.position.x + 16.f, ay},
              data.traversalProgress,
              sf::Color(52, 211, 153, 24), colors::Success, 11);
    ay += 32.f;

    sf::Text opHeader(boldFont, "Current Step", 12);
    opHeader.setFillColor(colors::TextSecondary);
    opHeader.setPosition({algoCard.position.x + 16.f, ay});
    target.draw(opHeader);
    ay += 18.f;

    sf::Text opBody(regularFont, wrapText(data.currentOperation, regularFont, 12, innerW), 12);
    opBody.setFillColor(colors::Warning);
    opBody.setPosition({algoCard.position.x + 16.f, ay});
    target.draw(opBody);
    ay += opBody.getLocalBounds().size.y + 18.f;

    sf::Text seqHeader(boldFont, data.sequenceLabel, 12);
    seqHeader.setFillColor(colors::TextSecondary);
    seqHeader.setPosition({algoCard.position.x + 16.f, ay});
    target.draw(seqHeader);
    ay += 20.f;

    if (data.routeEdgeCount >= 0) {
        const std::string routeStr = joinIdsWithNames(graph, data.sequenceItems, " -> ") +
                                     "\nDistance: " + std::to_string(data.routeEdgeCount) + " edges";
        sf::Text seqBody(regularFont, wrapText(routeStr, regularFont, 12, innerW), 12);
        seqBody.setFillColor(colors::Success);
        seqBody.setPosition({algoCard.position.x + 16.f, ay});
        target.draw(seqBody);
        ay += seqBody.getLocalBounds().size.y + 18.f;
    } else {
        std::vector<std::string> seqLabels;
        seqLabels.reserve(data.sequenceItems.size());
        for (int id : data.sequenceItems) {
            seqLabels.push_back(std::to_string(id));
        }
        const float usedH = drawChipRow(target, boldFont, {algoCard.position.x + 16.f, ay}, innerW,
                                        seqLabels,
                                        sf::Color(56, 189, 248, 25),
                                        sf::Color(56, 189, 248, 95),
                                        colors::PrimaryAccent);
        ay += usedH + 14.f;
    }

    if (!data.frontierLabel.empty() && ay + 48.f < algoCard.position.y + algoCard.size.y) {
        sf::Text frontHeader(boldFont, data.frontierLabel, 12);
        frontHeader.setFillColor(colors::TextSecondary);
        frontHeader.setPosition({algoCard.position.x + 16.f, ay});
        target.draw(frontHeader);
        ay += 20.f;

        std::vector<std::string> frontLabels;
        frontLabels.reserve(data.frontierItems.size());
        for (int id : data.frontierItems) {
            frontLabels.push_back(std::to_string(id));
        }
        const float usedH = drawChipRow(target, boldFont, {algoCard.position.x + 16.f, ay}, innerW,
                                        frontLabels,
                                        sf::Color(167, 139, 250, 22),
                                        sf::Color(167, 139, 250, 85),
                                        colors::SecondaryAccent);
        ay += usedH + 14.f;
    }

    if (ay + 36.f < algoCard.position.y + algoCard.size.y) {
        sf::Text infoBody(regularFont, wrapText(data.algorithmInfo, regularFont, 11, innerW), 11);
        infoBody.setFillColor(colors::TextMuted);
        infoBody.setPosition({algoCard.position.x + 16.f, ay});
        target.draw(infoBody);
    }
}

} // namespace campus::ui
