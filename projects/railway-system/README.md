# Smart Railway Network Scheduling and Route Optimisation

<!-- uc-header:start -->

<p align="center">
  <img src="https://img.shields.io/badge/College%20project-15131a?style=flat-square" alt="College project">
  <img src="https://img.shields.io/badge/Status-Runs%20locally-5b5650?style=flat-square" alt="Status: Runs locally">
  <img src="https://img.shields.io/badge/C%2B%2B17-30363d?style=flat-square" alt="C++17">
  <img src="https://img.shields.io/badge/DSA-30363d?style=flat-square" alt="DSA">
  <img src="https://img.shields.io/badge/CMake-30363d?style=flat-square" alt="CMake">
</p>

<p align="center"><a href="docs/Railway_System_Project_Report.docx">Report</a> · <a href="../README.md">All projects</a></p>

<!-- uc-header:end -->

<p align="center"><a href="https://chronicles-demos.vercel.app/railway-system/"><b>▶ Watch the demo video</b></a></p>


A console app in C++17 that runs a small railway network: trains, passengers, schedules, tickets and routes. Each part uses a different data structure or algorithm, so the whole project works as a hands-on tour of a Data Structures and Algorithms course (Semester II).

## What it does

| Area | What you can do | Built with |
|---|---|---|
| Trains | Add, update, delete, list and find trains | Classes and vectors |
| Scheduling | Sort trains by departure, priority, arrival or free seats | Merge sort, quick sort |
| Search | Find a train or passenger by ID | Linear and binary search |
| Undo | Take back the last changes | Stack |
| Arrivals and departures | Process trains in the order they arrive | Queue |
| Railway database | Store and look up records by ID | Binary search tree |
| Network | Stations and the tracks between them | Graph (adjacency list) |
| Routes | Fewest stops, any path, or the shortest distance | BFS, DFS, Dijkstra |
| Tickets | Check a ticket instantly | Hash table |
| Analytics | Occupancy, delays and route use | Reports in the console |

## Speed of each part

| Part | Algorithm | Average time | Worst time |
|---|---|---|---|
| Sorting | Merge sort | O(n log n) | O(n log n) |
| Sorting | Quick sort | O(n log n) | O(n²) |
| Search | Binary search | O(log n) | O(log n) |
| Undo, queue | Stack, queue | O(1) | O(1) |
| Database | BST | O(log n) | O(n) if unbalanced |
| Routes | BFS, DFS | O(V + E) | O(V + E) |
| Shortest route | Dijkstra (min-heap) | O((V + E) log V) | O((V + E) log V) |
| Tickets | Hash table | O(1) | O(n) |

## Run it

You need `g++` with C++17 (GCC 7 or newer, or Clang 5 or newer).

**With make**

```bash
cd projects/railway-system
make
./railway_system
```

**With CMake**

```bash
cd projects/railway-system
mkdir build && cd build
cmake ..
cmake --build .
./railway_system
```

On Windows, install MinGW-w64 or use WSL, then run the same commands.

## Folder layout

```
railway-system/
├── include/      class headers: Train, Passenger, Station, ScheduleManager, RailwayNetwork,
│                 RouteOptimizer, TicketManager, Analytics, Utils
├── src/          the matching .cpp files and main.cpp (the menu)
├── docs/         the project report (Word and Markdown)
├── Makefile
└── CMakeLists.txt
```

## Report

The full report explains every module, the class design, the test cases and the expected output:

- [Railway_System_Project_Report.docx](docs/Railway_System_Project_Report.docx)
- [railway_system_report.md](docs/railway_system_report.md) (the same report, readable on GitHub)

<!-- uc-footer:start -->

---

<p align="center"><a href="../README.md">← All projects</a> · <a href="../../README.md">University Chronicles</a> · Made by <a href="https://github.com/ZoroDev0">Zoro</a></p>

<!-- uc-footer:end -->
