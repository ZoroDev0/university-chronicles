#pragma once

#include <SFML/Graphics/Color.hpp>
#include <SFML/System/Vector2.hpp>
#include <array>

namespace campus::ui {

enum class AppMode {
    Overview = 0,
    CampusMap,
    BfsTraversal,
    DfsTraversal,
    ShortestRoute,
    LocationSearch,
    GraphData,
    AboutProject
};

enum class NodeVisualState {
    Default = 0,
    Unvisited,
    Discovered,
    Processing,
    Completed,
    Selected,
    Neighbour,
    ShortestPath
};

namespace colors {
    inline const sf::Color BackgroundMain{9, 13, 24};         // Deep obsidian canvas
    inline const sf::Color BackgroundSecondary{15, 21, 36};   // Chrome / sidebar surface
    inline const sf::Color Panel{21, 29, 48};                 // Card surface
    inline const sf::Color PanelElevated{29, 40, 64};         // Interactive / hover surface
    inline const sf::Color PrimaryAccent{56, 189, 248};       // Sky cyan (#38BDF8)
    inline const sf::Color SecondaryAccent{167, 139, 250};    // Soft violet (#A78BFA)
    inline const sf::Color Success{52, 211, 153};             // Emerald (#34D399)
    inline const sf::Color Warning{251, 191, 36};             // Amber (#FBBF24)
    inline const sf::Color Danger{248, 113, 113};             // Coral red (#F87171)
    inline const sf::Color TextMain{248, 250, 252};           // Crisp white (#F8FAFC)
    inline const sf::Color TextSecondary{203, 213, 225};      // Soft slate (#CBD5E1)
    inline const sf::Color TextMuted{136, 152, 178};          // Muted label (#8898B2)
    inline const sf::Color Border{255, 255, 255, 22};         // Subtle hairline border
    inline const sf::Color BorderStrong{255, 255, 255, 42};   // Focused hairline border
    inline const sf::Color Shadow{0, 0, 0, 85};               // Soft card drop shadow
    inline const sf::Color EdgeDefault{64, 78, 104};          // Muted graph edge
} // namespace colors

namespace layout {
    constexpr unsigned int DefaultWindowWidth = 1380;
    constexpr unsigned int DefaultWindowHeight = 860;
    constexpr float TopBarHeight = 66.f;
    constexpr float BottomBarHeight = 40.f;
    constexpr float SidebarWidth = 224.f;
    constexpr float InfoPanelWidth = 344.f;
    constexpr float NodeRadius = 26.f;
    constexpr float CardRadius = 12.f;
    constexpr float ButtonRadius = 8.f;
} // namespace layout

// Normalized [0, 1] coordinates for a balanced, non-overlapping campus layout.
inline const std::array<sf::Vector2f, 7>& getNormalizedNodePositions() {
    static const std::array<sf::Vector2f, 7> positions = {{
        {0.13f, 0.50f}, // 0: Main Gate
        {0.37f, 0.25f}, // 1: Administration Office
        {0.37f, 0.75f}, // 2: Central Library
        {0.63f, 0.14f}, // 3: Canteen
        {0.63f, 0.43f}, // 4: Computer Laboratory
        {0.63f, 0.78f}, // 5: Academic Block
        {0.87f, 0.54f}  // 6: Auditorium
    }};
    return positions;
}

} // namespace campus::ui
