import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { IncrementalAnalyticsRow, ScalingPoint } from '../../core/models/api.models';
import { ApiClientService } from '../../core/services/api-client.service';
import { fmtBytes, fmtDateTime, fmtDuration, fmtInt, humanize, shortId } from '../../core/util/format';
import { requestState } from '../../core/util/request-state';
import { ALGORITHM_ORDER, axisStyle, seriesColor } from '../../shared/charts/chart-theme';
import { ChartSpec, EchartCanvasComponent } from '../../shared/components/echart-canvas.component';
import { EpistemicNoticeComponent } from '../../shared/components/epistemic-notice.component';
import { StatePanelComponent } from '../../shared/components/state-panel.component';

type ScalingResponse = { environmentFilter: string; points: ScalingPoint[]; epistemicNotice: string };
type IncrementalResponse = { runs: IncrementalAnalyticsRow[]; epistemicNotice: string };

export function algorithmsIn(points: { algorithm: string }[]): string[] {
  const present = new Set(points.map((p) => p.algorithm));
  return [...ALGORITHM_ORDER.filter((a) => present.has(a)), ...[...present].filter((a) => !(ALGORITHM_ORDER as readonly string[]).includes(a))];
}

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [FormsModule, RouterLink, LucideAngularModule, StatePanelComponent, EchartCanvasComponent, EpistemicNoticeComponent],
  templateUrl: './analytics.component.html',
  styleUrl: './analytics.component.scss',
})
export class AnalyticsComponent {
  private readonly api = inject(ApiClientService);

  readonly fmtInt = fmtInt;
  readonly fmtDuration = fmtDuration;
  readonly fmtBytes = fmtBytes;
  readonly fmtDateTime = fmtDateTime;
  readonly humanize = humanize;
  readonly shortId = shortId;

  readonly scaling = requestState<ScalingResponse>();
  readonly incremental = requestState<IncrementalResponse>();
  readonly environments = signal<string[]>([]);
  environment = '';
  readonly showScalingTable = signal(false);

  readonly points = computed(() => this.scaling.data()?.points ?? []);
  readonly algs = computed(() => algorithmsIn(this.points()));
  readonly datasetCount = computed(() => new Set(this.points().map((p) => p.dataset_id)).size);
  readonly sortedPoints = computed(() =>
    [...this.points()].sort((a, b) => a.vertex_count - b.vertex_count || ALGORITHM_ORDER.indexOf(a.algorithm as never) - ALGORITHM_ORDER.indexOf(b.algorithm as never))
  );

  readonly timeSpec = computed<ChartSpec | null>(() => this.scatter((p) => p.median_time_ns / 1e6, 'median ms', (v) => fmtDuration(v * 1e6)));
  readonly memorySpec = computed<ChartSpec | null>(() =>
    this.scatter(
      (p) => (p.median_allocated_bytes ?? p.estimated_structure_bytes ?? null) === null ? null : (p.median_allocated_bytes ?? p.estimated_structure_bytes)! / 1024,
      'KiB',
      (v) => fmtBytes(v * 1024)
    )
  );

  readonly unionSpec = computed<ChartSpec | null>(() => {
    const runs = (this.incremental.data()?.runs ?? []).filter((r) => r.dsu_successful_unions != null).slice(0, 20).reverse();
    if (!runs.length) return null;
    const labels = runs.map((r) => `${shortId(r.experiment_id)}`);
    return (t) => ({
      grid: { top: 36, right: 16, bottom: 34, left: 56 },
      legend: { data: ['Merging unions', 'Redundant unions'] },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      xAxis: { type: 'category', data: labels, ...axisStyle(t, 'study'), splitLine: { show: false } },
      yAxis: { type: 'value', minInterval: 1, ...axisStyle(t, 'unions') },
      series: [
        { name: 'Merging unions', type: 'bar', stack: 'u', barMaxWidth: 22, itemStyle: { color: seriesColor(t, 'DSU') }, data: runs.map((r) => r.dsu_successful_unions ?? 0) },
        { name: 'Redundant unions', type: 'bar', stack: 'u', barMaxWidth: 22, itemStyle: { color: t.ink3, borderRadius: [3, 3, 0, 0] }, data: runs.map((r) => r.dsu_redundant_unions ?? 0) },
      ],
    });
  });

  constructor() {
    this.loadScaling(true);
    this.incremental.load(this.api.getIncrementalAnalytics());
  }

  loadScaling(captureEnvironments = false): void {
    this.scaling.load(this.api.getScalingAnalytics(this.environment || undefined), {
      onSuccess: (r) => {
        if (captureEnvironments || !this.environment) {
          this.environments.set([...new Set(r.points.map((p) => p.environment_target).filter(Boolean))].sort());
        }
      },
    });
  }

  reloadIncremental(): void {
    this.incremental.load(this.api.getIncrementalAnalytics());
  }

  private scatter(y: (p: ScalingPoint) => number | null, yName: string, fmt: (v: number) => string): ChartSpec | null {
    const pts = this.points();
    if (!pts.length) return null;
    const algs = this.algs();
    return (t) => ({
      grid: { top: 36, right: 20, bottom: 38, left: 64 },
      legend: { data: algs },
      tooltip: {
        trigger: 'item',
        formatter: (p: unknown) => {
          const d = p as { seriesName: string; data: { value: [number, number]; name: string } };
          return `${d.seriesName} · ${d.data.name}<br/>|V| ${fmtInt(d.data.value[0])} · ${fmt(d.data.value[1])}`;
        },
      },
      xAxis: { type: 'log', logBase: 10, ...axisStyle(t, '|V| (log)'), splitLine: { show: false }, min: (v: { min: number }) => Math.max(1, v.min / 2) },
      yAxis: { type: 'value', ...axisStyle(t, yName), scale: true },
      // Every measured point is drawn; the line joins the per-|V| median so datasets that share a
      // vertex count do not produce vertical zig-zags. Both series share the algorithm's name, so
      // one legend entry toggles them together.
      series: algs.flatMap((a) => {
        const data = pts
          .filter((p) => p.algorithm === a)
          .map((p) => ({ value: [Math.max(1, p.vertex_count), y(p)] as [number, number | null], name: p.dataset_name }))
          .filter((d): d is { value: [number, number]; name: string } => d.value[1] !== null)
          .sort((m, n) => m.value[0] - n.value[0]);
        return [
          {
            name: a,
            type: 'scatter',
            symbolSize: 8,
            itemStyle: { color: seriesColor(t, a), borderColor: t.surface, borderWidth: 1.5 },
            data,
          },
          {
            name: a,
            type: 'line',
            showSymbol: false,
            silent: true,
            tooltip: { show: false },
            lineStyle: { width: 2, color: seriesColor(t, a), opacity: 0.6 },
            data: medianByX(data.map((d) => d.value)),
          },
        ];
      }),
    });
  }
}

/** Median y for each distinct x, sorted by x. Exported for tests. */
export function medianByX(points: [number, number][]): [number, number][] {
  const byX = new Map<number, number[]>();
  for (const [x, y] of points) byX.set(x, [...(byX.get(x) ?? []), y]);
  return [...byX.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([x, ys]) => {
      const s = [...ys].sort((m, n) => m - n);
      const mid = Math.floor(s.length / 2);
      return [x, s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2];
    });
}
