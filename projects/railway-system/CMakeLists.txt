cmake_minimum_required(VERSION 3.14)
project(RailwaySystem VERSION 1.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Include directories
include_directories(${PROJECT_SOURCE_DIR}/include)

# Source files
set(SOURCES
    src/main.cpp
    src/Train.cpp
    src/Passenger.cpp
    src/Station.cpp
    src/ScheduleManager.cpp
    src/RailwayNetwork.cpp
    src/RouteOptimizer.cpp
    src/TicketManager.cpp
    src/Analytics.cpp
    src/Utils.cpp
)

add_executable(railway_system ${SOURCES})

# Compiler warnings
target_compile_options(railway_system PRIVATE
    $<$<CXX_COMPILER_ID:GNU,Clang,AppleClang>:-Wall -Wextra -O2>
    $<$<CXX_COMPILER_ID:MSVC>:/W4 /O2>
)
