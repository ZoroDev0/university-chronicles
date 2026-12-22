cmake_minimum_required(VERSION 3.20)
project(CampusNAV VERSION 1.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

include(FetchContent)

FetchContent_Declare(
    SFML
    GIT_REPOSITORY https://github.com/SFML/SFML.git
    GIT_TAG 3.1.0
    GIT_SHALLOW TRUE
)

FetchContent_MakeAvailable(SFML)

add_library(campus_core
    src/graph/CampusGraph.cpp
    src/algorithms/GraphAlgorithms.cpp
)

target_include_directories(campus_core PUBLIC
    ${CMAKE_CURRENT_SOURCE_DIR}/include
)

add_executable(CampusNAV
    src/main.cpp
    src/ui/CampusWindow.cpp
    src/ui/MapRenderer.cpp
    src/ui/Sidebar.cpp
    src/ui/InfoPanel.cpp
    src/ui/UIComponents.cpp
)

target_link_libraries(CampusNAV PRIVATE
    campus_core
    SFML::Graphics
)

enable_testing()
add_executable(graph_tests
    tests/graph_tests.cpp
)
target_link_libraries(graph_tests PRIVATE
    campus_core
)
add_test(NAME GraphTests COMMAND graph_tests)
