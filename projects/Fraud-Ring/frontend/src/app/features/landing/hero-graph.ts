/**
 * Deterministic illustrative graph for the landing hero. Positions and edges come from a
 * seeded PRNG, and every number shown next to the drawing (|V|, |E|, component count, BFS
 * order) is computed from this exact graph — nothing on the hero is a made-up statistic.
 */

export interface HeroNode {
  id: number;
  x: number;
  y: number;
  cluster: number; // -1 for isolated vertices
}

export interface HeroEdge {
  a: number;
  b: number;
}

export interface HeroGraph {
  nodes: HeroNode[];
  edges: HeroEdge[];
  /** Components (vertex id lists) in BFS discovery order, largest first. */
  components: number[][];
}

/** mulberry32: small, fast, deterministic 32-bit PRNG. */
export function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CLUSTERS = [
  { cx: 205, cy: 205, r: 92, size: 11 },
  { cx: 455, cy: 150, r: 70, size: 8 },
  { cx: 470, cy: 375, r: 66, size: 7 },
  { cx: 215, cy: 425, r: 52, size: 5 },
  { cx: 330, cy: 300, r: 30, size: 3 },
];
const ISOLATED = [
  { x: 92, y: 330 },
  { x: 590, y: 255 },
  { x: 350, y: 70 },
  { x: 600, y: 470 },
];

export function buildHeroGraph(seed = 20240917): HeroGraph {
  const rnd = prng(seed);
  const nodes: HeroNode[] = [];
  const edges: HeroEdge[] = [];
  const seen = new Set<string>();
  const addEdge = (a: number, b: number) => {
    if (a === b) return;
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (seen.has(key)) return;
    seen.add(key);
    edges.push({ a, b });
  };

  CLUSTERS.forEach((c, ci) => {
    const start = nodes.length;
    for (let i = 0; i < c.size; i++) {
      // Golden-angle spiral with jitter keeps clusters readable and non-overlapping.
      const t = (i + 0.5) / c.size;
      const ang = i * 2.39996 + rnd() * 0.5;
      const rad = c.r * Math.sqrt(t) * (0.85 + rnd() * 0.3);
      nodes.push({ id: nodes.length, x: c.cx + Math.cos(ang) * rad, y: c.cy + Math.sin(ang) * rad, cluster: ci });
    }
    // Random spanning tree guarantees each cluster is exactly one component...
    for (let i = 1; i < c.size; i++) addEdge(start + i, start + Math.floor(rnd() * i));
    // ...plus a few extra intra-cluster edges (cycles), never between clusters.
    const extra = Math.floor(c.size * 0.45);
    for (let k = 0; k < extra; k++) addEdge(start + Math.floor(rnd() * c.size), start + Math.floor(rnd() * c.size));
  });
  for (const p of ISOLATED) nodes.push({ id: nodes.length, x: p.x, y: p.y, cluster: -1 });

  return { nodes, edges, components: componentsBfs(nodes.length, edges) };
}

/** Weakly connected components via BFS over the undirected adjacency, largest first. */
export function componentsBfs(n: number, edges: HeroEdge[]): number[][] {
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const e of edges) {
    adj[e.a].push(e.b);
    adj[e.b].push(e.a);
  }
  const seen = new Array<boolean>(n).fill(false);
  const comps: number[][] = [];
  for (let s = 0; s < n; s++) {
    if (seen[s]) continue;
    const order: number[] = [];
    const queue = [s];
    seen[s] = true;
    while (queue.length) {
      const v = queue.shift()!;
      order.push(v);
      for (const w of adj[v]) {
        if (!seen[w]) {
          seen[w] = true;
          queue.push(w);
        }
      }
    }
    comps.push(order);
  }
  return comps.sort((x, y) => y.length - x.length);
}
