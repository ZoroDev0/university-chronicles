#pragma once

#include "utils/Constants.hpp"

#include <SFML/Graphics.hpp>
#include <array>
#include <string>

namespace campus::ui {

class Sidebar {
public:
    void render(sf::RenderTarget& target,
                const sf::Font& regularFont,
                const sf::Font& boldFont,
                sf::FloatRect bounds,
                AppMode activeMode,
                sf::Vector2f mousePos) const;

    int hitTest(sf::Vector2f point, sf::FloatRect bounds) const;

private:
    static const std::array<std::string, 8>& getItems();
    sf::FloatRect getItemBounds(int index, sf::FloatRect bounds) const;
};

} // namespace campus::ui
