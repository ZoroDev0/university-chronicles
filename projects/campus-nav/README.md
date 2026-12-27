# CAMPUS NAV — Smart Campus Navigation System

<!-- uc-header:start -->

<p align="center">
  <img src="https://img.shields.io/badge/College%20project-15131a?style=flat-square" alt="College project">
  <img src="https://img.shields.io/badge/Status-Runs%20locally-5b5650?style=flat-square" alt="Status: Runs locally">
  <img src="https://img.shields.io/badge/C%2B%2B17-30363d?style=flat-square" alt="C++17">
  <img src="https://img.shields.io/badge/SFML-30363d?style=flat-square" alt="SFML">
  <img src="https://img.shields.io/badge/BFS%2FDFS-30363d?style=flat-square" alt="BFS/DFS">
</p>

<p align="center"><a href="docs/CAMPUS_NAV_Project_Report.docx">Report</a> · <a href="../README.md">All projects</a></p>

<p align="center"><img src="docs/screenshots/01-overview.png" width="100%" alt="campus-nav screenshot"></p>

<!-- uc-header:end -->

<p align="center"><a href="https://chronicles-demos.vercel.app/campus-nav/"><b>▶ Watch the demo video</b></a></p>


A native macOS desktop application built with **C++17** and **SFML 3.1.0** for visualizing graph representations, Breadth-First Search (BFS), Depth-First Search (DFS), and unweighted shortest-path routing across a college campus.

---

## 1. Problem Statement & Objectives

Navigating a college campus involves understanding how buildings and facilities are connected. In Data Structures and Algorithms (DSA-I), a campus map is naturally modeled as an **undirected, unweighted graph** where locations are vertices and direct walkways are edges.

**Main Objectives:**
1. Model a 7-location, 8-edge college campus from a single authoritative dataset.
2. Generate and inspect both an **Adjacency Matrix** ($7 \times 7$) and an **Adjacency List** (`std::vector<std::vector<int>>`).
3. Implement and animate **Breadth-First Search (BFS)** using `std::queue` and a visited array.
4. Implement and animate **Depth-First Search (DFS)** using recursion and ascending neighbour order.
5. Compute and highlight **Shortest Paths** using BFS and parent-array reconstruction.
6. Support **Location Search** (case-insensitive name or numeric ID) and **Direct Neighbour Inspection**.
7. Keep all graph algorithms completely independent of SFML rendering and verify them with automated unit tests.

---

## 2. Technologies Used

- **Language:** C++17
- **Graphics Library:** SFML 3.1.0 (via CMake `FetchContent`)
- **Build System:** CMake 3.20+
- **Compiler:** Apple Clang (ARM64 macOS)
- **Typography:** Roboto (`assets/fonts/Roboto-Regular.ttf`, Apache 2.0 License)

---

## 3. Campus Dataset

### Vertices ($V = 7$)

| ID | Location |
|---|---|
| 0 | Main Gate |
| 1 | Administration Office |
| 2 | Central Library |
| 3 | Canteen |
| 4 | Computer Laboratory |
| 5 | Academic Block |
| 6 | Auditorium |

### Undirected Edges ($E = 8$)

`{0,1}`, `{0,2}`, `{1,3}`, `{1,4}`, `{2,5}`, `{3,5}`, `{4,6}`, `{5,6}`

---

## 4. Graph Theory & Algorithms

### Adjacency Matrix
A $7 \times 7$ symmetric matrix where `Matrix[i][j] = 1` if an edge exists between vertex `i` and vertex `j`, and `0` otherwise. All diagonal entries are `0` (no self-loops).
- See [docs/adjacency-matrix.txt](docs/adjacency-matrix.txt).

### Adjacency List
An array of vectors (`std::vector<std::vector<int>>`) storing each vertex's direct neighbours in ascending ID order for deterministic traversal.
- See [docs/adjacency-list.txt](docs/adjacency-list.txt).

### Breadth-First Search (BFS)
Explores the graph level by level starting from a chosen vertex using a FIFO `std::queue<int>` and `std::vector<bool> visited`.
- From vertex `0`: `0 -> 1 -> 2 -> 3 -> 4 -> 5 -> 6`
- See [docs/bfs-example.txt](docs/bfs-example.txt).

### Depth-First Search (DFS)
Explores one branch as deeply as possible before backtracking, using recursion and ascending neighbour order.
- From vertex `0`: `0 -> 1 -> 3 -> 5 -> 2 -> 6 -> 4`
- See [docs/dfs-example.txt](docs/dfs-example.txt).

### Shortest Path via BFS
In an **unweighted** graph, every edge has an equal cost of `1`. Because BFS visits vertices in non-decreasing order of distance (number of edges) from the source, the first time BFS reaches the destination is guaranteed to be a shortest path. A `parent` array records predecessors to reconstruct the route.
- Example (`0` Main Gate to `6` Auditorium): `Main Gate -> Administration Office -> Computer Laboratory -> Auditorium` (`3` edges).
- See [docs/shortest-path-example.txt](docs/shortest-path-example.txt).

### Time and Space Complexities

| Operation / Algorithm | Time Complexity | Space Complexity |
|---|---|---|
| Adjacency Matrix | $O(1)$ edge lookup | $O(V^2)$ |
| Adjacency List | $O(\text{deg}(u))$ neighbour scan | $O(V + E)$ |
| BFS Traversal | $O(V + E)$ | $O(V)$ |
| DFS Traversal | $O(V + E)$ | $O(V)$ |
| Shortest Path (BFS) | $O(V + E)$ | $O(V)$ |

---

## 5. Project Structure

```text
Campus NAV/
├── CMakeLists.txt
├── README.md
├── include/
│   ├── CampusData.hpp
│   ├── graph/CampusGraph.hpp
│   ├── algorithms/GraphAlgorithms.hpp
│   ├── ui/
│   │   ├── CampusWindow.hpp
│   │   ├── InfoPanel.hpp
│   │   ├── MapRenderer.hpp
│   │   ├── Sidebar.hpp
│   │   └── UIComponents.hpp
│   └── utils/Constants.hpp
├── src/
│   ├── main.cpp
│   ├── graph/CampusGraph.cpp
│   ├── algorithms/GraphAlgorithms.cpp
│   └── ui/
│       ├── CampusWindow.cpp
│       ├── InfoPanel.cpp
│       ├── MapRenderer.cpp
│       ├── Sidebar.cpp
│       └── UIComponents.cpp
├── assets/fonts/
├── docs/
│   ├── adjacency-matrix.txt
│   ├── adjacency-list.txt
│   ├── bfs-example.txt
│   ├── dfs-example.txt
│   ├── shortest-path-example.txt
│   └── viva-preparation.md
└── tests/
    └── graph_tests.cpp
```

---

## 6. Build, Test, and Run Instructions

### Configure
```bash
cmake -S . -B build -DCMAKE_BUILD_TYPE=Debug
```

### Build
```bash
cmake --build build --parallel 4
```

### Run Automated Tests
```bash
ctest --test-dir build --output-on-failure
```

### Launch Application
```bash
./build/CampusNAV
```

---

## 7. Application Features

- **Overview Dashboard**: Graph summary cards, quick-launch actions, and clickable campus directory.
- **Interactive Campus Map**: Click any node to highlight it, its direct neighbours, and its incident edges.
- **BFS & DFS Visualizers**: Event-driven step-by-step and animated playback (`Start`, `Pause`/`Resume`, `Step`, `Reset`) with live Queue / Recursion Stack inspection.
- **Shortest Route Finder**: Select any source and destination to highlight the minimum-edge route and view total distance.
- **Location Search**: Search by partial case-insensitive name or numeric ID (`0`–`6`).
- **Graph Data Explorer**: Switch between the $7 \times 7$ Adjacency Matrix and Adjacency List tables.

---

## 8. Limitations & Future Improvements

- **Limitations**: Fixed 7-vertex unweighted campus dataset; no edge weights (walking distances/times) or dynamic map editing.
- **Future Improvements**: Support weighted edges with Dijkstra's algorithm, custom campus graph loading from JSON/CSV, and zoom/pan camera controls.

<!-- uc-footer:start -->

---

<p align="center"><a href="../README.md">← All projects</a> · <a href="../../README.md">University Chronicles</a> · Made by <a href="https://github.com/ZoroDev0">Zoro</a></p>

<!-- uc-footer:end -->
