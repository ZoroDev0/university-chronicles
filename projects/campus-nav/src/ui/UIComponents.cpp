#include "ui/UIComponents.hpp"
#include "utils/Constants.hpp"

#include <algorithm>
#include <cmath>
#include <sstream>

namespace campus::ui {

sf::ConvexShape makeRoundedRect(sf::FloatRect bounds, float radius, unsigned int cornerPoints) {
    const float r = std::min({radius, bounds.size.x * 0.5f, bounds.size.y * 0.5f});
    sf::ConvexShape shape;

    if (r <= 0.5f) {
        shape.setPointCount(4);
        shape.setPoint(0, bounds.position);
        shape.setPoint(1, {bounds.position.x + bounds.size.x, bounds.position.y});
        shape.setPoint(2, {bounds.position.x + bounds.size.x, bounds.position.y + bounds.size.y});
        shape.setPoint(3, {bounds.position.x, bounds.position.y + bounds.size.y});
        return shape;
    }

    const unsigned int total = cornerPoints * 4;
    shape.setPointCount(total);

    const float x = bounds.position.x;
    const float y = bounds.position.y;
    const float w = bounds.size.x;
    const float h = bounds.size.y;

    const sf::Vector2f centers[4] = {
        {x + w - r, y + r},         // Top-right
        {x + w - r, y + h - r},     // Bottom-right
        {x + r, y + h - r},         // Bottom-left
        {x + r, y + r}              // Top-left
    };
    const float startAngles[4] = {-90.f, 0.f, 90.f, 180.f};

    unsigned int idx = 0;
    for (int c = 0; c < 4; ++c) {
        for (unsigned int p = 0; p < cornerPoints; ++p) {
            const float t = static_cast<float>(p) / static_cast<float>(cornerPoints - 1);
            const float deg = startAngles[c] + t * 90.f;
            const float rad = deg * 3.14159265f / 180.f;
            shape.setPoint(idx++, {
                centers[c].x + std::cos(rad) * r,
                centers[c].y + std::sin(rad) * r
            });
        }
    }

    return shape;
}

void drawRoundedPanel(sf::RenderTarget& target,
                      sf::FloatRect bounds,
                      float radius,
                      sf::Color fillColor,
                      sf::Color outlineColor,
                      float outlineThickness) {
    sf::ConvexShape shape = makeRoundedRect(bounds, radius);
    shape.setFillColor(fillColor);
    if (outlineThickness > 0.f && outlineColor.a > 0) {
        shape.setOutlineColor(outlineColor);
        shape.setOutlineThickness(outlineThickness);
    }
    target.draw(shape);
}

void drawShadowedCard(sf::RenderTarget& target,
                      sf::FloatRect bounds,
                      float radius,
                      sf::Color fillColor,
                      sf::Color outlineColor,
                      float outlineThickness) {
    const sf::FloatRect shadowBounds({bounds.position.x, bounds.position.y + 4.f}, bounds.size);
    drawRoundedPanel(target, shadowBounds, radius, colors::Shadow, sf::Color::Transparent, 0.f);
    drawRoundedPanel(target, bounds, radius, fillColor, outlineColor, outlineThickness);
}

void drawPanel(sf::RenderTarget& target,
               sf::FloatRect bounds,
               sf::Color fillColor,
               sf::Color outlineColor,
               float outlineThickness) {
    sf::RectangleShape rect(bounds.size);
    rect.setPosition(bounds.position);
    rect.setFillColor(fillColor);
    rect.setOutlineColor(outlineColor);
    rect.setOutlineThickness(outlineThickness);
    target.draw(rect);
}

void drawButton(sf::RenderTarget& target,
                const sf::Font& font,
                const UIButton& button,
                sf::Vector2f mousePos,
                unsigned int fontSize) {
    const bool hovered = !button.disabled && button.contains(mousePos);

    sf::Color fill = colors::PanelElevated;
    sf::Color outline = colors::Border;
    sf::Color textCol = colors::TextMain;

    if (button.disabled) {
        fill = sf::Color(20, 27, 45, 160);
        outline = sf::Color(255, 255, 255, 10);
        textCol = sf::Color(100, 116, 139);
    } else if (button.active) {
        fill = sf::Color(button.accentColor.r, button.accentColor.g, button.accentColor.b, 38);
        outline = sf::Color(button.accentColor.r, button.accentColor.g, button.accentColor.b, 190);
        textCol = button.accentColor;
    } else if (hovered) {
        fill = sf::Color(38, 52, 82);
        outline = sf::Color(button.accentColor.r, button.accentColor.g, button.accentColor.b, 150);
    }

    if (!button.disabled && (hovered || button.active)) {
        const sf::FloatRect glowBounds({button.bounds.position.x - 1.f, button.bounds.position.y + 2.f},
                                       {button.bounds.size.x + 2.f, button.bounds.size.y});
        drawRoundedPanel(target, glowBounds, layout::ButtonRadius,
                         sf::Color(button.accentColor.r, button.accentColor.g, button.accentColor.b, 18),
                         sf::Color::Transparent, 0.f);
    }

    drawRoundedPanel(target, button.bounds, layout::ButtonRadius, fill, outline, 1.f);

    sf::Text label(font, button.label, fontSize);
    label.setFillColor(textCol);
    const sf::FloatRect tb = label.getLocalBounds();
    const float tx = button.bounds.position.x + (button.bounds.size.x - tb.size.x) * 0.5f - tb.position.x;
    const float ty = button.bounds.position.y + (button.bounds.size.y - tb.size.y) * 0.5f - tb.position.y;
    label.setPosition({tx, ty});
    target.draw(label);
}

void drawBadge(sf::RenderTarget& target,
               const sf::Font& font,
               sf::Vector2f position,
               const std::string& text,
               sf::Color bgColor,
               sf::Color textColor,
               unsigned int fontSize) {
    sf::Text label(font, text, fontSize);
    label.setFillColor(textColor);
    const sf::FloatRect tb = label.getLocalBounds();

    const float padX = 12.f;
    const float padY = 6.f;
    const float h = tb.size.y + padY * 2.f + 3.f;
    const sf::FloatRect box(position, {tb.size.x + padX * 2.f, h});

    drawRoundedPanel(target, box, h * 0.5f, bgColor,
                     sf::Color(textColor.r, textColor.g, textColor.b, 95), 1.f);
    label.setPosition({position.x + padX - tb.position.x, position.y + padY - tb.position.y + 0.5f});
    target.draw(label);
}

float drawChip(sf::RenderTarget& target,
               const sf::Font& font,
               sf::Vector2f position,
               const std::string& text,
               sf::Color bgColor,
               sf::Color outlineColor,
               sf::Color textColor,
               unsigned int fontSize) {
    sf::Text label(font, text, fontSize);
    label.setFillColor(textColor);
    const sf::FloatRect tb = label.getLocalBounds();

    const float padX = 10.f;
    const float padY = 5.f;
    const float w = tb.size.x + padX * 2.f;
    const float h = tb.size.y + padY * 2.f + 3.f;
    drawRoundedPanel(target, {position, {w, h}}, 7.f, bgColor, outlineColor, 1.f);
    label.setPosition({position.x + padX - tb.position.x, position.y + padY - tb.position.y + 0.5f});
    target.draw(label);
    return w;
}

std::string wrapText(const std::string& text, const sf::Font& font, unsigned int charSize, float maxWidth) {
    std::istringstream paragraphs(text);
    std::string paragraph;
    std::string result;
    bool firstPara = true;

    while (std::getline(paragraphs, paragraph, '\n')) {
        if (!firstPara) {
            result += '\n';
        }
        firstPara = false;

        if (paragraph.empty()) {
            continue;
        }

        std::istringstream words(paragraph);
        std::string word;
        std::string currentLine;

        while (words >> word) {
            std::string candidate = currentLine.empty() ? word : currentLine + " " + word;
            sf::Text probe(font, candidate, charSize);
            if (probe.getLocalBounds().size.x > maxWidth && !currentLine.empty()) {
                result += currentLine + '\n';
                currentLine = word;
            } else {
                currentLine = candidate;
            }
        }
        if (!currentLine.empty()) {
            result += currentLine;
        }
    }

    return result;
}

} // namespace campus::ui
