# CAMPUS NAV — Viva Preparation Guide (DSA-I)

### 1. What is a graph?
A graph $G = (V, E)$ is a non-linear data structure consisting of a finite set of **vertices** (nodes) $V$ and a set of **edges** (connections) $E$ that pair vertices together.

### 2. What is a vertex?
A vertex (or node) is a fundamental unit of a graph representing an entity. In **CAMPUS NAV**, each of the 7 vertices represents a campus location (e.g., `Main Gate`, `Central Library`, `Auditorium`).

### 3. What is an edge?
An edge is a connection between two vertices. In **CAMPUS NAV**, each of the 8 edges represents a direct physical walkway between two campus locations (e.g., `{0, 1}` connects `Main Gate` and `Administration Office`).

### 4. What is the difference between a directed and an undirected graph?
- **Directed graph (Digraph):** Edges have a direction $(u \to v)$, so $(u, v)$ does not imply $(v, u)$.
- **Undirected graph:** Edges are bidirectional $\{u, v\}$, meaning you can travel both from $u$ to $v$ and from $v$ to $u$. **CAMPUS NAV** uses an undirected graph.

### 5. What is the difference between a weighted and an unweighted graph?
- **Weighted graph:** Each edge has an associated numerical cost (such as distance in meters or travel time).
- **Unweighted graph:** All edges are treated equally with a uniform cost of `1` hop. **CAMPUS NAV** uses an unweighted graph.

### 6. Compare Adjacency Matrix vs Adjacency List.
- **Adjacency Matrix:** Uses a $V \times V$ 2D array (`matrix[u][v] = 1` if an edge exists). Edge lookup is $O(1)$, but space is $O(V^2)$ and iterating over a vertex's neighbours takes $O(V)$.
- **Adjacency List:** Uses a vector of lists/vectors storing only existing neighbours for each vertex. Space is $O(V + E)$ and iterating over neighbours takes $O(\text{deg}(u))$, making it more efficient for sparse graphs.

### 7. What is Breadth-First Search (BFS)?
BFS is a graph traversal algorithm that explores vertices **level by level** (distance 0, then distance 1, then distance 2, etc.) from a starting vertex before moving deeper.

### 8. What is Depth-First Search (DFS)?
DFS is a graph traversal algorithm that explores **one branch as deeply as possible** along unvisited neighbours before backtracking to explore remaining branches.

### 9. Why does BFS use a queue?
A queue follows **FIFO (First-In, First-Out)** order. Vertices discovered earlier (closer to the start vertex) are processed before vertices discovered later, which naturally guarantees level-by-level exploration.

### 10. Why does DFS use recursion or a stack?
Recursion uses the call stack, which follows **LIFO (Last-In, First-Out)** order. The most recently discovered vertex is explored next, pushing deeper along a single path until no unvisited neighbours remain, at which point it backtracks.

### 11. What is a visited array?
A `visited` array (`std::vector<bool>`) tracks whether each vertex has already been discovered/visited. In a graph with cycles, it prevents infinite loops and ensures each vertex is processed at most once.

### 12. Why is BFS suitable for shortest paths in an unweighted graph?
Because all edges have equal weight (`1`), BFS visits vertices in increasing order of edge count from the source. Therefore, the **first time** BFS discovers the destination vertex, it is guaranteed to have reached it via a minimum-edge path. Dijkstra's algorithm is unnecessary here because there are no varying edge weights.

### 13. What is the time complexity of BFS?
$O(V + E)$ when using an adjacency list, because each vertex is enqueued/dequeued at most once ($O(V)$) and each undirected edge is examined at most twice ($O(E)$).

### 14. What is the time complexity of DFS?
$O(V + E)$ when using an adjacency list, because each vertex is visited once and all incident edges are scanned once per endpoint.

### 15. What is the space complexity of BFS and DFS?
$O(V)$ auxiliary space for the `visited` array, `parent` array, and the queue (BFS) or recursion call stack (DFS).

### 16. What are the advantages and disadvantages of both graph representations?
- **Adjacency Matrix:** Fast $O(1)$ edge existence check and simple to implement, but wastes memory ($O(V^2)$) on sparse graphs.
- **Adjacency List:** Memory-efficient ($O(V + E)$) and fast neighbour iteration for BFS/DFS, but checking if a specific edge $(u, v)$ exists takes $O(\text{deg}(u))$ time.

### 17. How does the application reconstruct a shortest path?
During BFS, whenever an unvisited neighbour `v` is discovered from `u`, we record `parent[v] = u`. Once the destination is reached, we start at `destination` and follow `parent` pointers backward until reaching `-1` (the source), then reverse the collected vector.

### 18. How are graph algorithms separated from graphical rendering?
`CampusGraph` and `GraphAlgorithms` are compiled into a standalone `campus_core` library with zero SFML headers. Instead of drawing directly, `GraphAlgorithms::bfs` and `GraphAlgorithms::dfs` emit a sequence of `TraversalEvent` objects (containing vertex ID, event type, traversal order, and queue/stack snapshots) which `CampusWindow` and `MapRenderer` consume to animate the UI.
