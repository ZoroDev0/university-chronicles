# Smart Railway Network Scheduling & Route Optimization System
### DSA Mini Project Report | C++ | Semester II

---

## 1. Project Overview

A complete console-based Railway Management System that demonstrates practical application of all major **Data Structures & Algorithms** using **Object-Oriented C++ (C++17)**. The system manages trains, passengers, schedules, routes, and ticket verification through an interactive 12-option menu.

---

## 2. Folder Structure

```
railway_system/
├── include/               ← Header files (.h)
│   ├── Train.h
│   ├── Passenger.h
│   ├── Station.h
│   ├── ScheduleManager.h
│   ├── RailwayNetwork.h
│   ├── RouteOptimizer.h
│   ├── TicketManager.h
│   ├── Analytics.h
│   └── Utils.h
├── src/                   ← Implementation files (.cpp)
│   ├── Train.cpp
│   ├── Passenger.cpp
│   ├── Station.cpp
│   ├── ScheduleManager.cpp
│   ├── RailwayNetwork.cpp
│   ├── RouteOptimizer.cpp
│   ├── TicketManager.cpp
│   ├── Analytics.cpp
│   └── main.cpp
├── docs/
│   └── project_report.md
├── CMakeLists.txt
└── Makefile
```

---

## 3. OOP Class Design

| Class              | Responsibility                                   |
|--------------------|--------------------------------------------------|
| `Train`            | Train entity with operator overloading           |
| `Passenger`        | Passenger entity with ticket linkage             |
| `Station`          | Graph node representing a railway station        |
| `ScheduleManager`  | CRUD + Sorting + Searching + Stack/Queue         |
| `RailwayNetwork`   | BST (train/station IDs) + Graph (adjacency list) |
| `RouteOptimizer`   | BFS, DFS, Dijkstra algorithms                    |
| `TicketManager`    | Hash Table with chaining                         |
| `Analytics`        | Aggregated report generation                     |
| `Utils`            | Console formatting, I/O helpers                  |

---

## 4. DSA Modules — Explanation & Complexity

### 4.1 Merge Sort
- **Where**: `ScheduleManager::sortTrains_Merge()`
- **How**: Divide-and-conquer. Recursively splits the array into halves, sorts each half, then merges using a temporary buffer.
- **Keys**: Departure Time, Arrival Time, Priority, Seat Availability
- **Time Complexity**: O(n log n) — Best / Average / Worst
- **Space Complexity**: O(n) — auxiliary array needed for merge step

### 4.2 Quick Sort
- **Where**: `ScheduleManager::sortTrains_Quick()`
- **How**: Pick pivot (last element), partition into elements smaller/larger, recurse on both halves. Customizable comparator via `std::function`.
- **Time Complexity**: O(n log n) average | O(n²) worst case (sorted input)
- **Space Complexity**: O(log n) — call stack for recursion

### 4.3 Linear Search
- **Where**: `ScheduleManager::linearSearchTrain/Passenger()`
- **How**: Scan every element sequentially until match found or end reached.
- **Time Complexity**: O(n)
- **Space Complexity**: O(1)

### 4.4 Binary Search
- **Where**: `ScheduleManager::binarySearchTrain/Passenger()`
- **How**: Requires sorted data. Repeatedly halves the search space by comparing mid-element to target.
- **Precondition**: Array is sorted by ID before search
- **Time Complexity**: O(log n)
- **Space Complexity**: O(1)

### 4.5 Stack (Undo System)
- **Where**: `ScheduleManager` — `undoStack` (`std::stack<Operation>`)
- **How**: Every mutating operation (add/update/delete) pushes an `Operation` snapshot. Undo pops the stack and reverses the operation.
- **Operations**: Push O(1) | Pop O(1) | Peek O(1)
- **Space Complexity**: O(k) where k = number of recorded operations

### 4.6 Queue (Arrival & Departure)
- **Where**: `ScheduleManager` — `arrivalQueue`, `departureQueue` (`std::queue<Train>`)
- **How**: Trains are enqueued (FIFO). Processing dequeues the front train.
- **Operations**: Enqueue O(1) | Dequeue O(1) | Front O(1)
- **Space Complexity**: O(n)

### 4.7 Binary Search Tree (BST)
- **Where**: `RailwayNetwork` — `trainBST`, `stationBST`
- **How**: Each node stores a key (int ID). Left subtree < root < right subtree. Deletion handles three cases: leaf, one child, two children (replace with in-order successor).
- **Traversals**: Inorder (sorted output), Preorder (copy-safe), Postorder (safe deletion)
- **Time Complexity**: O(log n) average | O(n) worst (skewed tree)
- **Space Complexity**: O(n)

### 4.8 Graph (Adjacency List)
- **Where**: `RailwayNetwork` — `adjList` (`unordered_map<string, vector<Edge>>`)
- **Structure**: Each station maps to a list of `Edge` structs storing destination, distance (km), and travel time (min).
- **Stations**: 10 Indian railway cities
- **Edges**: 13 bidirectional connections
- **Space Complexity**: O(V + E)

### 4.9 BFS — Breadth First Search
- **Where**: `RouteOptimizer::bfs()`
- **Purpose**: Find the route with the **minimum number of stops**.
- **How**: Uses a queue of paths. At each level, explores all neighbors before going deeper. First path to reach destination has minimum stops.
- **Time Complexity**: O(V + E)
- **Space Complexity**: O(V) — visited set + path queue

### 4.10 DFS — Depth First Search
- **Where**: `RouteOptimizer::dfs()`
- **Purpose**: **Explore all possible routes** between two stations.
- **How**: Recursive backtracking. Explores each neighbor, recurses, then unmarks visited on backtrack. Collects all complete paths.
- **Time Complexity**: O(V + E)
- **Space Complexity**: O(V) — recursion stack + visited vector

### 4.11 Dijkstra's Algorithm
- **Where**: `RouteOptimizer::dijkstraByDistance()` and `dijkstraByTime()`
- **Purpose**: Find **shortest path by distance** or **minimum travel time**.
- **How**: Uses a `priority_queue<pair<int,string>>` (min-heap). Relaxes edges greedily — always processes the node with the lowest current distance.
- **Time Complexity**: O((V + E) log V)
- **Space Complexity**: O(V) — distance map + priority queue

### 4.12 Hash Table (Separate Chaining)
- **Where**: `TicketManager` — `table` (`vector<list<TicketEntry>>`)
- **Hash Function**: `djb2` — `hash = hash * 33 + char`, modulo TABLE_SIZE (101, prime)
- **Collision Resolution**: Each bucket is a `std::list<TicketEntry>` (linked list chaining)
- **Time Complexity**: O(1) average | O(n) worst case (all collisions)
- **Space Complexity**: O(TABLE_SIZE + n)

---

## 5. Time & Space Complexity Summary

| Module              | Algorithm/DS             | Time Complexity          | Space Complexity |
|---------------------|--------------------------|--------------------------|------------------|
| Train Sorting       | Merge Sort               | O(n log n) — all cases   | O(n)             |
| Train Sorting       | Quick Sort               | O(n log n) avg / O(n²)   | O(log n)         |
| Search              | Linear Search            | O(n)                     | O(1)             |
| Search              | Binary Search            | O(log n)                 | O(1)             |
| Undo System         | Stack (Push/Pop)         | O(1)                     | O(k)             |
| Arrival/Departure   | Queue (FIFO)             | O(1)                     | O(n)             |
| Railway Database    | BST (insert/search/del)  | O(log n) avg / O(n) worst| O(n)             |
| Network Graph       | Adjacency List           | O(V + E) traversal       | O(V + E)         |
| Route (Min Stops)   | BFS                      | O(V + E)                 | O(V)             |
| Route (All Paths)   | DFS                      | O(V + E)                 | O(V)             |
| Shortest Route      | Dijkstra                 | O((V+E) log V)           | O(V)             |
| Ticket Verification | Hash Table (Chaining)    | O(1) avg / O(n) worst    | O(TABLE_SIZE+n)  |

---

## 6. Sample Test Cases

### Test 1: Route Optimization — BFS (Mumbai → Bengaluru)
**Expected**: Minimum stop path via Hyderabad
**Result**: `Mumbai --> Hyderabad --> Bengaluru` | Stops: 1 ✅

### Test 2: Route Optimization — DFS (Mumbai → Nashik)
**Expected**: All paths explored
**Result**:
- `Mumbai --> Pune --> Nashik` [1 stop]
- `Mumbai --> Nashik` [0 stops]
- `Mumbai --> Hyderabad --> Pune --> Nashik` [2 stops] ✅

### Test 3: Ticket Verification (Hash Table)
- Insert TKT-1001 → Bucket 96 ✅
- Verify TKT-1001 → VALID ✅
- Verify TKT-9999 → INVALID ✅

### Test 4: Analytics Dashboard
- Most Occupied: Duronto Express (97.8%)
- Delayed Trains: 2 (Duronto 25 min, Jan Shatabdi 10 min)
- Most Used Route: Mumbai → Pune ✅

### Test 5: Binary Search (Train ID 101)
- Sort by ID, then binary search
- Found at correct index ✅

### Test 6: Undo Stack
- Add Train → push ADD_TRAIN to stack
- Undo → train removed
- Delete Train → push DEL_TRAIN to stack
- Undo → train restored ✅

### Test 7: BST Traversals (IDs: 101, 102, 103, 104, 105, 106, 107)
- Inorder:  101 102 103 104 105 106 107 ✅ (sorted)
- Preorder: 101 102 103 104 105 106 107 (insertion order)
- Postorder: left-right-root pattern ✅

---

## 7. Sample Output Excerpt

```
*******************************************************************************
   SMART RAILWAY NETWORK SCHEDULING & ROUTE OPTIMIZATION SYSTEM
                    DSA Project | C++ | Semester II
*******************************************************************************

  Loading sample data...
  [OK]  Train added: Deccan Queen
  [OK]  Ticket TKT-1001 inserted. Bucket: 96
  [OK]  Station added: Mumbai
  ...

9. ROUTE OPTIMIZATION
BFS — Mumbai to Bengaluru:
  Algorithm       : BFS (Minimum Stops)
  Path            : Mumbai --> Hyderabad --> Bengaluru
  Stops covered   : 1

Dijkstra — Mumbai to Bengaluru (distance):
  Algorithm       : Dijkstra (Shortest Distance)
  Path            : Mumbai --> Hyderabad --> Bengaluru
  Stops covered   : 1
  Total Distance  : 1280 km
  Total Time      : 1260 min

ANALYTICS DASHBOARD:
  Most  Occupied  : [104] Duronto Express  (97.8%)
  Least Occupied  : [105] Gatimaan Express  (0.0%)
  Most  Used Route: Mumbai --> Pune
```

---

## 8. Build & Run Instructions

```bash
# Build
cd railway_system
make

# Run
./railway_system
```

### Using CMake (alternative)
```bash
mkdir build && cd build
cmake ..
make
./railway_system
```

---

## 9. OOP Features Used

| Feature             | Where Used                                                   |
|---------------------|--------------------------------------------------------------|
| Classes & Objects   | Train, Passenger, Station, ScheduleManager, etc.            |
| Constructors        | All classes have default + parameterized constructors        |
| Encapsulation       | Private members in ScheduleManager, BST, TicketManager      |
| Inheritance         | — (all classes are independent; composition used instead)   |
| Polymorphism        | `getComparator()` returns `std::function` comparators        |
| Operator Overloading| `Train::operator==`, `operator<`, `operator>`, `operator<<` |

---

## 10. Conclusion

This project successfully demonstrates 8+ fundamental Data Structures & Algorithms in a single cohesive real-world application:

- **Sorting**: Merge Sort & Quick Sort with time measurements
- **Searching**: Linear & Binary with index reporting  
- **Stack**: Complete undo/redo for schedule changes
- **Queue**: FIFO arrival & departure management
- **BST**: Railway database with all 3 traversals
- **Graph**: Weighted adjacency list for 10 stations
- **BFS/DFS/Dijkstra**: Route optimization with complexity display
- **Hash Table**: O(1) average ticket verification

The code is modular, well-documented, and industry-standard C++17.
