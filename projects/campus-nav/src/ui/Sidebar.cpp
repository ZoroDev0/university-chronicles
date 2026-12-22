#include "ui/Sidebar.hpp"
#include "ui/UIComponents.hpp"

namespace campus::ui {

const std::array<std::string, 8>& Sidebar::getItems() {
    static const std::array<std::string, 8> items = {
        "Overview",
        "Campus Map",
        "BFS Traversal",
        "DFS Traversal",
        "Shortest Route",
        "Location Search",
        "Graph Data",
        "About Project"
    };
    return items;
}

sf::FloatRect Sidebar::getItemBounds(int index, sf::FloatRect bounds) const {
    const float padX = 14.f;
    const float startY = bounds.position.y + 46.f;
    const float itemH = 40.f;
    const float gap = 6.f;
    return {
        {bounds.position.x + padX, startY + static_cast<float>(index) * (itemH + gap)},
        {bounds.size.x - padX * 2.f, itemH}
    };
}

int Sidebar::hitTest(sf::Vector2f point, sf::FloatRect bounds) const {
    const auto& items = getItems();
    for (int i = 0; i < static_cast<int>(items.size()); ++i) {
        if (getItemBounds(i, bounds).contains(point)) {
            return i;
        }
    }
    return -1;
}

void Sidebar::render(sf::RenderTarget& target,
                     const sf::Font& regularFont,
                     const sf::Font& boldFont,
                     sf::FloatRect bounds,
                     AppMode activeMode,
                     sf::Vector2f mousePos) const {
    drawPanel(target, bounds, colors::BackgroundSecondary, colors::Border, 1.f);

    sf::Text header(boldFont, "EXPLORER", 11);
    header.setFillColor(colors::TextMuted);
    header.setPosition({bounds.position.x + 20.f, bounds.position.y + 18.f});
    target.draw(header);

    const auto& items = getItems();
    for (int i = 0; i < static_cast<int>(items.size()); ++i) {
        const sf::FloatRect itemRect = getItemBounds(i, bounds);
        const bool isActive = static_cast<int>(activeMode) == i;
        const bool isHovered = itemRect.contains(mousePos);

        sf::Color fill = sf::Color::Transparent;
        sf::Color outline = sf::Color::Transparent;
        sf::Color textCol = colors::TextMuted;

        if (isActive) {
            fill = sf::Color(56, 189, 248, 28);
            outline = sf::Color(56, 189, 248, 120);
            textCol = colors::TextMain;
        } else if (isHovered) {
            fill = colors::Panel;
            outline = colors::Border;
            textCol = colors::TextSecondary;
        }

        drawRoundedPanel(target, itemRect, layout::ButtonRadius, fill, outline, 1.f);

        if (isActive) {
            drawRoundedPanel(target,
                             {{itemRect.position.x + 6.f, itemRect.position.y + 9.f}, {3.5f, itemRect.size.y - 18.f}},
                             2.f, colors::PrimaryAccent, sf::Color::Transparent, 0.f);
        }

        sf::Text label(isActive ? boldFont : regularFont, items[i], 13);
        label.setFillColor(textCol);
        label.setPosition({itemRect.position.x + 20.f, itemRect.position.y + 11.f});
        target.draw(label);
    }

    // Subtle footer card in sidebar
    const sf::FloatRect footerRect(
        {bounds.position.x + 14.f, bounds.position.y + bounds.size.y - 78.f},
        {bounds.size.x - 28.f, 62.f}
    );
    drawRoundedPanel(target, footerRect, 10.f, colors::Panel, colors::Border, 1.f);

    sf::Text footTitle(boldFont, "DSA-I Case Study", 12);
    footTitle.setFillColor(colors::TextMain);
    footTitle.setPosition({footerRect.position.x + 12.f, footerRect.position.y + 12.f});
    target.draw(footTitle);

    sf::Text footSub(regularFont, "C++17  |  SFML 3.1.0", 11);
    footSub.setFillColor(colors::TextMuted);
    footSub.setPosition({footerRect.position.x + 12.f, footerRect.position.y + 32.f});
    target.draw(footSub);
}

} // namespace campus::ui
