import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { IncrementalSimulationResponse, IncrementalStepOutcome } from '../../core/models/api.models';
import { ApiClientService } from '../../core/services/api-client.service';
import { ToastService } from '../../core/services/toast.service';
import { WorkspaceStateService } from '../../core/services/workspace-state.service';
import { fmtDuration, fmtInt, shortId } from '../../core/util/format';
import { requestState } from '../../core/util/request-state';
import { axisStyle, seriesColor } from '../../shared/charts/chart-theme';
import { CytoscapeGraphComponent, GraphVisualEdge, GraphVisualNode } from '../../shared/components/cytoscape-graph.component';
import { ChartSpec, EchartCanvasComponent } from '../../shared/components/echart-canvas.component';
import { EpistemicNoticeComponent } from '../../shared/components/epistemic-notice.component';
import { StatePanelComponent } from '../../shared/components/state-panel.component';

export const INLINE_EDGE_LIMIT = 500;
export const REBUILD_COMPARE_MAX_V = 5000;

export interface ParsedSandbox {
  vertices: string[];
  edges: { source: string; target: string }[];
  errors: string[];
}

/**
 * Parse the sandbox text: vertices separated by commas/whitespace; one edge per line as
 * "A-B", "A,B", "A B" or "A->B". Reports malformed lines instead of guessing.
 */
export function parseSandbox(verticesText: string, edgesText: string): ParsedSandbox {
  const vertices = [...new Set(verticesText.split(/[\s,;]+/).map((v) => v.trim()).filter(Boolean))];
  const edges: { source: string; target: string }[] = [];
  const errors: string[] = [];
  edgesText.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith('#')) return;
    const parts = line.split(/\s*(?:->|-|,|\s)\s*/).filter(Boolean);
    if (parts.length !== 2) {
      errors.push(`Line ${i + 1}: expected two endpoints, got “${line}”`);
      return;
    }
    edges.push({ source: parts[0], target: parts[1] });
  });
  if (edges.length > INLINE_EDGE_LIMIT) errors.push(`At most ${INLINE_EDGE_LIMIT} inline edges are accepted (got ${edges.length}).`);
  if (!edges.length && !errors.length) errors.push('Enter at least one edge.');
  return { vertices, edges, errors };
}

type Source = 'sandbox' | 'dataset';

@Component({
  selector: 'app-incremental',
  standalone: true,
  imports: [FormsModule, LucideAngularModule, StatePanelComponent, EchartCanvasComponent, CytoscapeGraphComponent, EpistemicNoticeComponent],
  templateUrl: './incremental.component.html',
  styleUrl: './incremental.component.scss',
})
export class IncrementalComponent {
  private readonly api = inject(ApiClientService);
  private readonly toast = inject(ToastService);
  readonly state = inject(WorkspaceStateService);

  readonly fmtInt = fmtInt;
  readonly fmtDuration = fmtDuration;
  readonly shortId = shortId;
  readonly rebuildMax = REBUILD_COMPARE_MAX_V;

  readonly source = signal<Source>('sandbox');
  verticesText = 'A, B, C, D, E, F';
  edgesText = 'A-B\nC-D\nB-C\nA-C\nE-F\nD-E';
  maxEdges = 60;
  compareWithRebuilds = true;
  persist = true;

  readonly result = requestState<IncrementalSimulationResponse>();
  readonly parseErrors = signal<string[]>([]);
  readonly step = signal(0); // number of steps applied in the replay (0..n)
  /** Vertex universe the last run was based on (sandbox list, or endpoints for dataset runs). */
  private readonly sandboxVertices = signal<string[]>([]);

  readonly rebuildAllowed = computed(() => (this.state.activeDataset()?.nodeCount ?? 0) <= REBUILD_COMPARE_MAX_V);

  readonly steps = computed<IncrementalStepOutcome[]>(() => this.result.data()?.steps ?? []);
  readonly currentStep = computed(() => {
    const i = this.step();
    return i > 0 ? (this.steps()[i - 1] ?? null) : null;
  });

  readonly replayNodes = computed<GraphVisualNode[]>(() => {
    const applied = this.steps().slice(0, this.step());
    const cur = this.currentStep();
    const ids = new Set<string>(this.source() === 'sandbox' ? this.sandboxVertices() : []);
    for (const s of this.steps()) {
      ids.add(s.source);
      ids.add(s.target);
    }
    const degree = new Map<string, number>();
    for (const s of applied) {
      degree.set(s.source, (degree.get(s.source) ?? 0) + 1);
      degree.set(s.target, (degree.get(s.target) ?? 0) + 1);
    }
    return [...ids].map((id) => ({
      id,
      label: id,
      degree: degree.get(id) ?? 0,
      isolated: !degree.get(id),
      emphasis: !!cur && (cur.source === id || cur.target === id),
    }));
  });

  readonly replayEdges = computed<GraphVisualEdge[]>(() => {
    const cur = this.step();
    return this.steps()
      .slice(0, cur)
      .map((s) => ({ id: String(s.stepNumber), source: s.source, target: s.target, emphasis: s.stepNumber === cur, edgeSign: null }));
  });

  readonly costSpec = computed<ChartSpec | null>(() => {
    const steps = this.steps();
    const res = this.result.data();
    if (!steps.length || !res) return null;
    const hasRebuild = steps.some((s) => s.dfsRebuildTimeNs > 0 || s.bfsRebuildTimeNs > 0);
    const cum = (pick: (s: IncrementalStepOutcome) => number) => {
      let acc = 0;
      return steps.map((s) => +((acc += pick(s)) / 1e6).toFixed(4));
    };
    const x = steps.map((s) => s.stepNumber);
    const series = [{ name: 'DSU (incremental)', key: 'DSU', data: cum((s) => s.dsuStepTimeNs) }];
    if (hasRebuild) {
      series.push({ name: 'DFS full rebuild', key: 'DFS', data: cum((s) => s.dfsRebuildTimeNs) });
      series.push({ name: 'BFS full rebuild', key: 'BFS', data: cum((s) => s.bfsRebuildTimeNs) });
    }
    return (t) => ({
      grid: { top: 36, right: 16, bottom: 34, left: 56 },
      tooltip: { trigger: 'axis', valueFormatter: (v: unknown) => `${Number(v).toFixed(3)} ms` },
      legend: { data: series.map((s) => s.name) },
      xAxis: { type: 'category', data: x, ...axisStyle(t, 'edge #'), splitLine: { show: false } },
      yAxis: { type: 'value', ...axisStyle(t, 'cumulative ms') },
      series: series.map((s) => ({
        name: s.name,
        type: 'line',
        showSymbol: false,
        lineStyle: { width: 2, color: seriesColor(t, s.key) },
        itemStyle: { color: seriesColor(t, s.key) },
        data: s.data,
      })),
    });
  });

  readonly componentSpec = computed<ChartSpec | null>(() => {
    const steps = this.steps();
    const res = this.result.data();
    if (!steps.length || !res) return null;
    const cur = this.step();
    return (t) => ({
      grid: { top: 16, right: 16, bottom: 34, left: 56 },
      legend: { show: false },
      tooltip: { trigger: 'axis' },
      xAxis: { type: 'category', data: [0, ...steps.map((s) => s.stepNumber)], ...axisStyle(t, 'edge #'), splitLine: { show: false } },
      yAxis: { type: 'value', minInterval: 1, ...axisStyle(t, 'components') },
      series: [
        {
          name: 'Components',
          type: 'line',
          step: 'end',
          showSymbol: false,
          lineStyle: { width: 2, color: t.accent },
          itemStyle: { color: t.accent },
          data: [res.initialComponentCount, ...steps.map((s) => s.componentCountAfter)],
          markLine: cur > 0 ? { symbol: 'none', silent: true, lineStyle: { color: t.ink3, type: 'dashed' }, label: { show: false }, data: [{ xAxis: cur }] } : undefined,
        },
      ],
    });
  });

  private lastDataset: string | null = null;

  constructor() {
    effect(() => {
      const id = this.state.activeDatasetId();
      untracked(() => {
        if (id === this.lastDataset) return;
        this.lastDataset = id;
        if (this.source() === 'dataset') this.result.reset();
      });
    });
  }

  setSource(s: Source): void {
    if (s === this.source()) return;
    this.source.set(s);
    this.result.reset();
    this.parseErrors.set([]);
    this.step.set(0);
  }

  run(): void {
    if (this.result.loading()) return;
    this.parseErrors.set([]);
    if (this.source() === 'sandbox') {
      const parsed = parseSandbox(this.verticesText, this.edgesText);
      if (parsed.errors.length) {
        this.parseErrors.set(parsed.errors);
        return;
      }
      this.sandboxVertices.set(parsed.vertices);
      this.submit({ vertices: parsed.vertices, edgeSequence: parsed.edges, compareWithRebuilds: this.compareWithRebuilds, persistExperiment: false });
    } else {
      const ds = this.state.activeDataset();
      if (!ds) return;
      const maxEdges = Math.max(1, Math.min(500, Math.floor(this.maxEdges || 1)));
      this.maxEdges = maxEdges;
      this.sandboxVertices.set([]);
      this.submit({
        datasetId: ds.id,
        maxEdges,
        compareWithRebuilds: this.compareWithRebuilds && this.rebuildAllowed(),
        persistExperiment: this.persist,
      });
    }
  }

  private submit(req: Parameters<ApiClientService['simulateIncremental']>[0]): void {
    this.step.set(0);
    this.result.load(this.api.simulateIncremental(req), {
      keepData: false,
      onSuccess: (r) => {
        this.step.set(r.steps.length);
        this.toast.show(r.allStepsVerifiedEquivalent ? 'success' : 'danger', 'Simulation completed', `${fmtInt(r.totalInsertedEdges)} insertions · ${r.initialComponentCount} → ${r.finalComponentCount} components`, 3000);
      },
    });
  }

  setStep(v: number): void {
    this.step.set(Math.max(0, Math.min(this.steps().length, Number(v))));
  }

  speedup(r: IncrementalSimulationResponse): string {
    const rebuild = Math.min(r.totalDfsRebuildTimeNs || Infinity, r.totalBfsRebuildTimeNs || Infinity);
    if (!Number.isFinite(rebuild) || r.totalDsuTimeNs <= 0) return '—';
    return `${(rebuild / r.totalDsuTimeNs).toFixed(1)}×`;
  }
}
