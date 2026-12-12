import { GraphEdgeDto, GraphNodeDto, SubgraphResponse } from '../core/models/api.models';
import { canTrace, distributionRows, TRACE_MAX_VERTICES } from './algorithm-lab/algorithm-lab.component';
import { algorithmsIn, medianByX } from './analytics/analytics.component';
import { upsertStatuses } from './benchmark-center/benchmark-center.component';
import { mergeSubgraph, toVisualNode, VIEW_NODE_CAP } from './graph-explorer/graph-explorer.component';
import { guessColumn } from './imports/imports.component';
import { parseSandbox } from './incremental/incremental.component';
import { buildHeroGraph, componentsBfs } from './landing/hero-graph';
import { REPORT_FORMATS, REPORT_TYPES } from './reports/reports.component';

const node = (id: string, rank: number | null = null, degree = 1): GraphNodeDto => ({
  id: Number(id.replace(/\D/g, '')) || 0,
  nodeIndex: 0,
  externalId: id,
  nodeType: 'ACCOUNT',
  degree,
  inDegree: 0,
  outDegree: degree,
  componentRank: rank,
});
const edge = (id: number, a: string, b: string): GraphEdgeDto => ({
  id,
  sourceNodeIndex: 0,
  targetNodeIndex: 0,
  sourceExternalId: a,
  targetExternalId: b,
  relationshipType: 'TRANSFER',
  duplicate: false,
});
const sub = (nodes: GraphNodeDto[], edges: GraphEdgeDto[]): SubgraphResponse => ({
  datasetId: 'd',
  mode: 'NEIGHBORHOOD',
  directionality: 'UNDIRECTED',
  projectionMode: 'NATIVE_UNDIRECTED',
  totalVerticesInDataset: 100,
  totalEdgesInDataset: 100,
  returnedVertices: nodes.length,
  returnedEdges: edges.length,
  truncated: false,
  nodes,
  edges,
  metadata: {},
});

describe('Algorithm lab rules', () => {
  it('only allows step traces where the server accepts them (|V| ≤ 100)', () => {
    expect(TRACE_MAX_VERTICES).toBe(100);
    expect(canTrace(100)).toBe(true);
    expect(canTrace(101)).toBe(false);
    expect(canTrace(null)).toBe(false);
  });

  it('turns the size distribution map into rows sorted by size', () => {
    expect(distributionRows({ '10': 1, '1': 4, '3': 2 })).toEqual([
      { size: 1, count: 4 },
      { size: 3, count: 2 },
      { size: 10, count: 1 },
    ]);
    expect(distributionRows(null)).toEqual([]);
  });
});

describe('Graph explorer view merging', () => {
  it('adds new vertices and edges without duplicates and keeps known component ranks', () => {
    const merged = mergeSubgraph([node('A', 1), node('B', 1)], [edge(1, 'A', 'B')], sub([node('B', null), node('C', null)], [edge(1, 'A', 'B'), edge(2, 'B', 'C')]));
    expect(merged.nodes.map((n) => n.externalId)).toEqual(['A', 'B', 'C']);
    expect(merged.nodes.find((n) => n.externalId === 'B')?.componentRank).toBe(1);
    expect(merged.edges.map((e) => e.id)).toEqual([1, 2]);
    expect(merged.added).toBe(1);
  });

  it('never grows past the vertex cap and drops edges to vertices outside the view', () => {
    const many = Array.from({ length: 5 }, (_, i) => node(`N${i}`));
    const merged = mergeSubgraph([node('A')], [], sub(many, [edge(9, 'A', 'N4')]), 3);
    expect(merged.nodes.length).toBe(3);
    expect(merged.capped).toBe(true);
    expect(merged.edges).toEqual([]);
    expect(VIEW_NODE_CAP).toBe(1500);
  });

  it('maps DTOs to canvas nodes keyed by external id', () => {
    const v = toVisualNode(node('X', 2, 0));
    expect(v.id).toBe('X');
    expect(v.isolated).toBe(true);
    expect(v.componentRank).toBe(2);
  });
});

describe('Import column guessing', () => {
  it('prefers exact names, then substrings, else empty', () => {
    expect(guessColumn(['step', 'source_id', 'target_id'], ['source_id', 'source'])).toBe('source_id');
    expect(guessColumn(['SRC_ACCOUNT', 'DST'], ['source', 'src'])).toBe('SRC_ACCOUNT');
    expect(guessColumn(['a', 'b'], ['weight'])).toBe('');
  });
});

describe('Incremental sandbox parsing', () => {
  it('accepts dash, comma, space and arrow separators', () => {
    const p = parseSandbox('A, B C', 'A-B\nB,C\nC D\nD->E\n# comment\n');
    expect(p.errors).toEqual([]);
    expect(p.vertices).toEqual(['A', 'B', 'C']);
    expect(p.edges).toEqual([
      { source: 'A', target: 'B' },
      { source: 'B', target: 'C' },
      { source: 'C', target: 'D' },
      { source: 'D', target: 'E' },
    ]);
  });

  it('reports malformed lines and empty input instead of guessing', () => {
    expect(parseSandbox('', 'A-B-C').errors[0]).toContain('Line 1');
    expect(parseSandbox('A', '').errors).toEqual(['Enter at least one edge.']);
    const tooMany = Array.from({ length: 501 }, (_, i) => `v${i}-w${i}`).join('\n');
    expect(parseSandbox('', tooMany).errors.some((e) => e.includes('500'))).toBe(true);
  });
});

describe('Benchmark status list', () => {
  it('upserts by experiment id, newest first, bounded', () => {
    const base = { datasetId: 'd', datasetName: 'D', completedMeasuredRuns: 0, totalPlannedMeasuredRuns: 3 };
    const list = upsertStatuses(
      [{ ...base, experimentId: 'a', status: 'RUNNING', createdAt: '2026-01-01' }],
      [
        { ...base, experimentId: 'a', status: 'COMPLETED', createdAt: '2026-01-01', completedMeasuredRuns: 3 },
        { ...base, experimentId: 'b', status: 'QUEUED', createdAt: '2026-01-02' },
      ],
      5
    );
    expect(list.map((s) => s.experimentId)).toEqual(['b', 'a']);
    expect(list[1].status).toBe('COMPLETED');
    expect(list[1].completedMeasuredRuns).toBe(3);
  });
});

describe('Analytics series order', () => {
  it('keeps algorithm colours/order fixed regardless of data order', () => {
    expect(algorithmsIn([{ algorithm: 'DSU' }, { algorithm: 'BASELINE' }, { algorithm: 'DFS' }])).toEqual(['DFS', 'DSU', 'BASELINE']);
  });
});

describe('Report options', () => {
  it('offers exactly the report types and formats the backend accepts', () => {
    expect([...REPORT_TYPES].sort()).toEqual(['ALGORITHM_ANALYSIS', 'BENCHMARK_REPORT', 'COMPREHENSIVE', 'DATASET_PROFILE', 'INCREMENTAL_STUDY']);
    expect([...REPORT_FORMATS].sort()).toEqual(['CSV', 'HTML', 'JSON', 'MARKDOWN']);
  });
});

describe('Landing hero graph', () => {
  it('is deterministic and its displayed component count is computed from the drawing', () => {
    const a = buildHeroGraph();
    const b = buildHeroGraph();
    expect(a.edges).toEqual(b.edges);
    // 5 seeded clusters (each a spanning tree + extra edges) + 4 isolated vertices
    expect(a.components.length).toBe(9);
    expect(a.components.reduce((s, c) => s + c.length, 0)).toBe(a.nodes.length);
    expect(a.components.filter((c) => c.length === 1).length).toBe(4);
  });

  it('finds weakly connected components with BFS', () => {
    expect(componentsBfs(5, [{ a: 0, b: 1 }, { a: 1, b: 2 }, { a: 3, b: 4 }]).map((c) => c.length)).toEqual([3, 2]);
  });
});

describe('medianByX', () => {
  it('collapses repeated x values to their median and sorts by x', () => {
    expect(medianByX([[80, 3], [24, 1], [80, 1], [80, 2], [400, 4], [400, 6]])).toEqual([[24, 1], [80, 2], [400, 5]]);
  });
});
