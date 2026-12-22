#pragma once

#include <SFML/Graphics.hpp>
#include <string>

namespace campus::ui {

struct UIButton {
    sf::FloatRect bounds;
    std::string label;
    bool active = false;
    bool disabled = false;
    sf::Color accentColor{56, 189, 248};

    bool contains(sf::Vector2f point) const {
        return bounds.contains(point);
    }
};

sf::ConvexShape makeRoundedRect(sf::FloatRect bounds, float radius, unsigned int cornerPoints = 8);

void drawRoundedPanel(sf::RenderTarget& target,
                      sf::FloatRect bounds,
                      float radius,
                      sf::Color fillColor,
                      sf::Color outlineColor,
                      float outlineThickness = 1.f);

void drawShadowedCard(sf::RenderTarget& target,
                      sf::FloatRect bounds,
                      float radius,
                      sf::Color fillColor,
                      sf::Color outlineColor,
                      float outlineThickness = 1.f);

void drawPanel(sf::RenderTarget& target,
               sf::FloatRect bounds,
               sf::Color fillColor,
               sf::Color outlineColor,
               float outlineThickness = 1.f);

void drawButton(sf::RenderTarget& target,
                const sf::Font& font,
                const UIButton& button,
                sf::Vector2f mousePos,
                unsigned int fontSize = 13);

void drawBadge(sf::RenderTarget& target,
               const sf::Font& font,
               sf::Vector2f position,
               const std::string& text,
               sf::Color bgColor,
               sf::Color textColor,
               unsigned int fontSize = 12);

float drawChip(sf::RenderTarget& target,
               const sf::Font& font,
               sf::Vector2f position,
               const std::string& text,
               sf::Color bgColor,
               sf::Color outlineColor,
               sf::Color textColor,
               unsigned int fontSize = 12);

std::string wrapText(const std::string& text, const sf::Font& font, unsigned int charSize, float maxWidth);

} // namespace campus::ui
