import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import {
  AlgorithmComparisonResponse,
  AlgorithmExecutionResponse,
  AlgorithmMetricsDto,
  AlgorithmType,
  ValidationSummaryDto,
} from '../../core/models/api.models';
import { ApiClientService } from '../../core/services/api-client.service';
import { ToastService } from '../../core/services/toast.service';
import { WorkspaceStateService } from '../../core/services/workspace-state.service';
import { fmtBytes, fmtDateTime, fmtDuration, fmtInt, humanize, shortId } from '../../core/util/format';
import { requestState } from '../../core/util/request-state';
import { ALGORITHM_ORDER, axisStyle, seriesColor } from '../../shared/charts/chart-theme';
import { ChartSpec, EchartCanvasComponent } from '../../shared/components/echart-canvas.component';
import { EpistemicNoticeComponent } from '../../shared/components/epistemic-notice.component';
import { StatePanelComponent } from '../../shared/components/state-panel.component';

/** Server limits (AlgorithmLabService): step traces only for |V| ≤ 100, the O(V·(V+E)) baseline only for |V| ≤ 5000. */
export const TRACE_MAX_VERTICES = 100;
export const BASELINE_MAX_VERTICES = 5000;

export function canTrace(vertexCount: number | null | undefined): boolean {
  return vertexCount != null && vertexCount <= TRACE_MAX_VERTICES;
}

/** Component-size distribution map (size → count) as rows sorted by size. */
export function distributionRows(dist: Record<string, number> | null | undefined): { size: number; count: number }[] {
  return Object.entries(dist ?? {})
    .map(([k, v]) => ({ size: Number(k), count: Number(v) }))
    .filter((r) => Number.isFinite(r.size))
    .sort((a, b) => a.size - b.size);
}

type Mode = 'single' | 'compare';

@Component({
  selector: 'app-algorithm-lab',
  standalone: true,
  imports: [FormsModule, RouterLink, LucideAngularModule, StatePanelComponent, EchartCanvasComponent, EpistemicNoticeComponent],
  templateUrl: './algorithm-lab.component.html',
  styleUrl: './algorithm-lab.component.scss',
})
export class AlgorithmLabComponent {
  private readonly api = inject(ApiClientService);
  private readonly toast = inject(ToastService);
  readonly state = inject(WorkspaceStateService);

  readonly fmtInt = fmtInt;
  readonly fmtDuration = fmtDuration;
  readonly fmtBytes = fmtBytes;
  readonly fmtDateTime = fmtDateTime;
  readonly humanize = humanize;
  readonly shortId = shortId;
  readonly traceMax = TRACE_MAX_VERTICES;
  readonly baselineMax = BASELINE_MAX_VERTICES;

  readonly algorithms: { key: AlgorithmType; label: string; note: string }[] = [
    { key: 'DFS', label: 'DFS', note: 'Iterative depth-first search, explicit stack' },
    { key: 'BFS', label: 'BFS', note: 'Breadth-first search, FIFO queue' },
    { key: 'DSU', label: 'DSU', note: 'Union–find, path compression + union by size' },
    { key: 'BASELINE', label: 'Baseline', note: 'Naive O(V·(V+E)) oracle, small graphs only' },
  ];

  readonly mode = signal<Mode>('single');
  readonly algorithm = signal<AlgorithmType>('DSU');
  readonly trace = signal(false);
  persist = true;
  includeBaseline = true;

  readonly single = requestState<AlgorithmExecutionResponse>();
  readonly compare = requestState<AlgorithmComparisonResponse>();
  readonly traceIndex = signal(0);

  readonly vertexCount = computed(() => this.state.activeDataset()?.nodeCount ?? null);
  readonly traceAllowed = computed(() => canTrace(this.vertexCount()));
  readonly baselineAllowed = computed(() => (this.vertexCount() ?? Infinity) <= BASELINE_MAX_VERTICES);
  readonly running = computed(() => this.single.loading() || this.compare.loading());

  readonly currentTrace = computed(() => this.single.data()?.traceEvents[this.traceIndex()] ?? null);
  readonly singleDist = computed(() => distributionRows(this.single.data()?.componentSizeDistribution));
  readonly compareRows = computed(() => {
    const res = this.compare.data();
    if (!res) return [];
    const order = (a: string) => ALGORITHM_ORDER.indexOf(a as (typeof ALGORITHM_ORDER)[number]);
    const rows = [...res.results].sort((a, b) => order(a.algorithm) - order(b.algorithm));
    const fastest = Math.min(...rows.map((r) => r.executionTimeNs));
    return rows.map((r) => ({ ...r, ratio: fastest > 0 ? r.executionTimeNs / fastest : 1 }));
  });

  readonly distSpec = computed<ChartSpec | null>(() => {
    const rows = this.mode() === 'single' ? this.singleDist() : distributionRows(this.compare.data()?.componentSizeDistribution);
    if (!rows.length) return null;
    return (t) => ({
      grid: { top: 16, right: 12, bottom: 34, left: 44 },
      legend: { show: false },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (p: unknown) => {
        const i = (p as { dataIndex: number }[])[0].dataIndex;
        return `|C| = ${rows[i].size}<br/>${fmtInt(rows[i].count)} component(s)`;
      } },
      xAxis: { type: 'category', data: rows.map((r) => String(r.size)), ...axisStyle(t, '|C|'), splitLine: { show: false } },
      yAxis: { type: 'value', minInterval: 1, ...axisStyle(t, 'count') },
      series: [{ type: 'bar', name: 'Components', barMaxWidth: 22, itemStyle: { color: t.accent, borderRadius: [3, 3, 0, 0] }, data: rows.map((r) => r.count) }],
    });
  });

  readonly timeSpec = computed<ChartSpec | null>(() => {
    const rows = this.compareRows();
    if (!rows.length) return null;
    return (t) => ({
      grid: { top: 8, right: 70, bottom: 26, left: 72 },
      legend: { show: false },
      tooltip: { trigger: 'item', formatter: (p: unknown) => {
        const i = (p as { dataIndex: number }).dataIndex;
        return `${rows[i].algorithm}<br/>${fmtDuration(rows[i].executionTimeNs)}`;
      } },
      yAxis: { type: 'category', inverse: true, data: rows.map((r) => r.algorithm), ...axisStyle(t), splitLine: { show: false } },
      xAxis: { type: 'value', ...axisStyle(t, 'ms'), axisLabel: { ...axisStyle(t).axisLabel, formatter: (v: number) => `${v}` } },
      series: [{
        type: 'bar',
        barMaxWidth: 16,
        data: rows.map((r) => ({ value: +(r.executionTimeNs / 1e6).toFixed(4), itemStyle: { color: seriesColor(t, r.algorithm), borderRadius: [0, 3, 3, 0] } })),
        label: { show: true, position: 'right', color: t.ink2, fontFamily: 'IBM Plex Mono', fontSize: 10, formatter: (p: { dataIndex: number }) => fmtDuration(rows[p.dataIndex].executionTimeNs) },
      }],
    });
  });

  private lastDataset: string | null = null;

  constructor() {
    effect(() => {
      const id = this.state.activeDatasetId();
      untracked(() => {
        if (id === this.lastDataset) return;
        this.lastDataset = id;
        this.single.reset();
        this.compare.reset();
        this.traceIndex.set(0);
      });
    });
    // Never send includeTrace for graphs the server will reject (HTTP 400 for |V| > 100).
    effect(() => {
      const allowed = this.traceAllowed();
      untracked(() => {
        if (!allowed) this.trace.set(false);
        if (!this.baselineAllowed() && this.algorithm() === 'BASELINE') this.algorithm.set('DSU');
      });
    });
  }

  selectAlgorithm(a: AlgorithmType): void {
    if (a === 'BASELINE' && !this.baselineAllowed()) return;
    this.algorithm.set(a);
  }

  run(): void {
    const ds = this.state.activeDataset();
    if (!ds || this.running()) return;
    if (ds.status !== 'READY') {
      this.toast.show('warning', 'Dataset not ready', `${ds.name} is ${ds.status}.`);
      return;
    }
    if (this.mode() === 'single') {
      this.traceIndex.set(0);
      this.single.load(
        this.api.executeAlgorithm({
          datasetId: ds.id,
          algorithm: this.algorithm(),
          includeTrace: this.trace() && canTrace(ds.nodeCount),
          persistResults: this.persist,
        }),
        {
          keepData: false,
          onSuccess: (r) => this.toast.show('success', `${r.metrics.algorithm} completed`, `${fmtInt(r.componentCount)} components · ${fmtDuration(r.metrics.executionTimeNs)}`, 3000),
        }
      );
    } else {
      this.compare.load(
        this.api.compareAlgorithms({ datasetId: ds.id, includeBaselineIfSmall: this.includeBaseline && this.baselineAllowed(), persistResults: this.persist }),
        {
          keepData: false,
          onSuccess: (r) => this.toast.show(r.validation.valid ? 'success' : 'danger', 'Comparison completed', r.validation.allAlgorithmsEquivalent ? 'All algorithms produced the same partition.' : 'Partitions differ — see validation.', 3500),
        }
      );
    }
  }

  cancel(): void {
    this.single.cancel();
    this.compare.cancel();
    this.toast.show('info', 'Request cancelled', 'The browser stopped waiting; the server may still finish the run.', 3500);
  }

  stepTrace(delta: number): void {
    const n = this.single.data()?.traceEvents.length ?? 0;
    if (!n) return;
    this.traceIndex.set(Math.max(0, Math.min(n - 1, this.traceIndex() + delta)));
  }

  setTrace(i: number): void {
    this.traceIndex.set(Number(i));
  }

  structureLabel(alg: AlgorithmType | undefined): string {
    return alg === 'DSU' ? 'parent[]' : alg === 'DFS' ? 'stack (LIFO)' : alg === 'BFS' ? 'queue (FIFO)' : 'structure';
  }

  timing(dbNs: number, buildNs: number, algNs: number): { label: string; ns: number; share: number; cls: string }[] {
    const total = dbNs + buildNs + algNs || 1;
    return [
      { label: 'Database load', ns: dbNs, share: dbNs / total, cls: 't-db' },
      { label: 'Graph build', ns: buildNs, share: buildNs / total, cls: 't-build' },
      { label: 'Algorithm', ns: algNs, share: algNs / total, cls: 't-alg' },
    ];
  }

  memory(m: AlgorithmMetricsDto): string {
    if (m.threadAllocatedBytes != null && m.threadAllocatedBytes >= 0) return fmtBytes(m.threadAllocatedBytes);
    return fmtBytes(m.estimatedAuxiliaryBytes);
  }

  checks(v: ValidationSummaryDto, includeEquivalence: boolean): { label: string; ok: boolean }[] {
    const list = [
      { label: 'Every vertex in exactly one component', ok: v.everyVertexInExactlyOneComponent },
      { label: 'All edge endpoints share a component', ok: v.allEdgeEndpointsShareComponent },
      { label: 'Every component internally reachable', ok: v.everyComponentInternallyReachable },
      { label: 'Isolated vertices are singletons', ok: v.isolatedVerticesAreSingletons },
    ];
    if (includeEquivalence) list.push({ label: 'All algorithms produce the same partition', ok: v.allAlgorithmsEquivalent });
    return list;
  }

  onTraceKey(ev: KeyboardEvent): void {
    if (ev.key === 'ArrowRight') {
      this.stepTrace(1);
      ev.preventDefault();
    } else if (ev.key === 'ArrowLeft') {
      this.stepTrace(-1);
      ev.preventDefault();
    }
  }
}
