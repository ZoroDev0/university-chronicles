"""Warehouse graph topology, stations, walkways, racks, and deterministic shortest-path routing."""
from collections import deque
from dataclasses import dataclass


GRID_WIDTH = 10   # x: 0..9
GRID_HEIGHT = 7   # y: 0..6

HORIZONTAL_AISLE_ROWS = [0, 2, 4, 6]
VERTICAL_AISLE_COLS = [0, 3, 6, 9]


@dataclass(frozen=True)
class NodeDef:
    id: str
    x: int
    y: int
    kind: str  # aisle, pickup, delivery, walkway


@dataclass(frozen=True)
class SegmentDef:
    id: str
    start_node: str
    end_node: str
    direction: str
    is_walkway_crossing: bool


@dataclass(frozen=True)
class StationDef:
    id: str
    label: str
    node_id: str
    x: int
    y: int
    kind: str  # pickup, delivery, walkway


PICKUP_STATIONS: dict[str, StationDef] = {
    "P-01": StationDef("P-01", "Pickup Zone 1 (Rack A)", "N-1-0", 1, 0, "pickup"),
    "P-02": StationDef("P-02", "Pickup Zone 2 (Rack B)", "N-4-0", 4, 0, "pickup"),
    "P-03": StationDef("P-03", "Pickup Zone 3 (Rack C)", "N-7-0", 7, 0, "pickup"),
    "P-04": StationDef("P-04", "Pickup Zone 4 (Rack D)", "N-2-2", 2, 2, "pickup"),
    "P-05": StationDef("P-05", "Pickup Zone 5 (Rack E)", "N-5-2", 5, 2, "pickup"),
    "P-06": StationDef("P-06", "Pickup Zone 6 (Rack F)", "N-8-2", 8, 2, "pickup"),
}

DELIVERY_STATIONS: dict[str, StationDef] = {
    "D-01": StationDef("D-01", "Pack Station 1", "N-1-6", 1, 6, "delivery"),
    "D-02": StationDef("D-02", "Pack Station 2", "N-4-6", 4, 6, "delivery"),
    "D-03": StationDef("D-03", "Pack Station 3", "N-7-6", 7, 6, "delivery"),
    "D-04": StationDef("D-04", "Pack Station 4", "N-9-6", 9, 6, "delivery"),
}

WALKWAY_ZONES: dict[str, StationDef] = {
    "W-01": StationDef("W-01", "Central Walkway West", "N-3-4", 3, 4, "walkway"),
    "W-02": StationDef("W-02", "Central Walkway East", "N-6-4", 6, 4, "walkway"),
    "W-03": StationDef("W-03", "West Perimeter Crossing", "N-0-4", 0, 4, "walkway"),
    "W-04": StationDef("W-04", "East Perimeter Crossing", "N-9-4", 9, 4, "walkway"),
}

STORAGE_RACKS: list[dict] = [
    {"id": f"R-{row_idx + 1}{block_idx + 1}", "x": x, "y": y, "width": 2, "height": 1}
    for row_idx, y in enumerate([1, 3, 5])
    for block_idx, x in enumerate([1, 4, 7])
]


def _build_graph() -> tuple[dict[str, NodeDef], dict[str, SegmentDef], dict[str, list[tuple[str, str]]]]:
    nodes: dict[str, NodeDef] = {}
    segments: dict[str, SegmentDef] = {}
    adjacency: dict[str, list[tuple[str, str]]] = {}

    pickup_nodes = {s.node_id for s in PICKUP_STATIONS.values()}
    delivery_nodes = {s.node_id for s in DELIVERY_STATIONS.values()}
    walkway_nodes = {s.node_id for s in WALKWAY_ZONES.values()}

    def ensure_node(x: int, y: int) -> str:
        nid = f"N-{x}-{y}"
        if nid not in nodes:
            if nid in pickup_nodes:
                kind = "pickup"
            elif nid in delivery_nodes:
                kind = "delivery"
            elif nid in walkway_nodes:
                kind = "walkway"
            else:
                kind = "aisle"
            nodes[nid] = NodeDef(nid, x, y, kind)
            adjacency[nid] = []
        return nid

    # Horizontal aisle segments: A-01 .. A-36
    seg_idx = 1
    for y in HORIZONTAL_AISLE_ROWS:
        for x in range(GRID_WIDTH - 1):
            u = ensure_node(x, y)
            v = ensure_node(x + 1, y)
            sid = f"A-{seg_idx:02d}"
            is_crossing = (y == 4) and (x in {0, 2, 3, 5, 6, 8})
            segments[sid] = SegmentDef(sid, u, v, "BIDIRECTIONAL", is_crossing)
            adjacency[u].append((v, sid))
            adjacency[v].append((u, sid))
            seg_idx += 1

    # Vertical connector segments: V-01 .. V-24
    v_idx = 1
    for x in VERTICAL_AISLE_COLS:
        for y in range(GRID_HEIGHT - 1):
            u = ensure_node(x, y)
            v = ensure_node(x, y + 1)
            sid = f"V-{v_idx:02d}"
            is_crossing = y in {3, 4}
            segments[sid] = SegmentDef(sid, u, v, "BIDIRECTIONAL", is_crossing)
            adjacency[u].append((v, sid))
            adjacency[v].append((u, sid))
            v_idx += 1

    # Ensure deterministic neighbor ordering
    for nid in adjacency:
        adjacency[nid].sort(key=lambda item: (item[1], item[0]))

    return nodes, segments, adjacency


NODES, SEGMENTS, ADJACENCY = _build_graph()


def resolve_location_to_node(location: str) -> str:
    """Resolve a pickup/delivery/walkway station ID or node ID to a canonical node ID."""
    if location in PICKUP_STATIONS:
        return PICKUP_STATIONS[location].node_id
    if location in DELIVERY_STATIONS:
        return DELIVERY_STATIONS[location].node_id
    if location in WALKWAY_ZONES:
        return WALKWAY_ZONES[location].node_id
    if location in NODES:
        return location
    raise ValueError(f"Unknown warehouse location: {location}")


def find_shortest_path(start_location: str, end_location: str) -> tuple[list[str], list[str]]:
    """
    Deterministic BFS shortest path on the unweighted warehouse graph.
    Returns (node_path, segment_path).
    """
    start = resolve_location_to_node(start_location)
    goal = resolve_location_to_node(end_location)
    if start == goal:
        return [start], []

    queue: deque[tuple[str, list[str], list[str]]] = deque([(start, [start], [])])
    visited: set[str] = {start}

    while queue:
        curr, node_path, seg_path = queue.popleft()
        for nxt, seg_id in ADJACENCY.get(curr, []):
            if nxt in visited:
                continue
            new_nodes = node_path + [nxt]
            new_segs = seg_path + [seg_id]
            if nxt == goal:
                return new_nodes, new_segs
            visited.add(nxt)
            queue.append((nxt, new_nodes, new_segs))

    raise ValueError(f"No route found between {start_location} and {end_location}")


def find_segment_between(node_a: str, node_b: str) -> str | None:
    """Return segment ID directly connecting node_a and node_b, or None."""
    for nxt, seg_id in ADJACENCY.get(node_a, []):
        if nxt == node_b:
            return seg_id
    return None


def get_walkway_segments() -> list[str]:
    """Return sorted list of segment IDs intersecting human walkways."""
    return sorted([sid for sid, seg in SEGMENTS.items() if seg.is_walkway_crossing])


def get_static_map_metadata() -> dict:
    """Return static warehouse topology metadata for the SVG map."""
    return {
        "grid_width": GRID_WIDTH,
        "grid_height": GRID_HEIGHT,
        "nodes": [
            {"id": n.id, "x": n.x, "y": n.y, "kind": n.kind}
            for n in NODES.values()
        ],
        "racks": STORAGE_RACKS,
        "pickup_stations": [
            {"id": s.id, "label": s.label, "node_id": s.node_id, "x": s.x, "y": s.y}
            for s in PICKUP_STATIONS.values()
        ],
        "delivery_stations": [
            {"id": s.id, "label": s.label, "node_id": s.node_id, "x": s.x, "y": s.y}
            for s in DELIVERY_STATIONS.values()
        ],
        "walkways": [
            {"id": s.id, "label": s.label, "node_id": s.node_id, "x": s.x, "y": s.y}
            for s in WALKWAY_ZONES.values()
        ],
    }
