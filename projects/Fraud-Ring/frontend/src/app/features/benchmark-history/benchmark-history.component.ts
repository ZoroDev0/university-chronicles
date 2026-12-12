import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import {
  BenchmarkComparisonResponse,
  BenchmarkResultsResponse,
  BenchmarkStatusResponse,
  PagedApiResponse,
} from '../../core/models/api.models';
import { ApiClientService } from '../../core/services/api-client.service';
import { fmtDateTime, fmtDuration, fmtInt, shortId } from '../../core/util/format';
import { requestState } from '../../core/util/request-state';
import { ALGORITHM_ORDER, axisStyle, seriesColor } from '../../shared/charts/chart-theme';
import { BenchmarkResultsComponent } from '../../shared/components/benchmark-results.component';
import { ChartSpec, EchartCanvasComponent } from '../../shared/components/echart-canvas.component';
import { PagerComponent } from '../../shared/components/pager.component';
import { StatePanelComponent } from '../../shared/components/state-panel.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

export const COMPARE_MIN = 2;
export const COMPARE_MAX = 10;

@Component({
  selector: 'app-benchmark-history',
  standalone: true,
  imports: [RouterLink, LucideAngularModule, StatePanelComponent, StatusBadgeComponent, PagerComponent, BenchmarkResultsComponent, EchartCanvasComponent],
  templateUrl: './benchmark-history.component.html',
  styleUrl: './benchmark-history.component.scss',
})
export class BenchmarkHistoryComponent {
  private readonly api = inject(ApiClientService);

  readonly fmtInt = fmtInt;
  readonly fmtDateTime = fmtDateTime;
  readonly fmtDuration = fmtDuration;
  readonly shortId = shortId;
  readonly compareMax = COMPARE_MAX;

  readonly list = requestState<PagedApiResponse<BenchmarkStatusResponse>>();
  readonly detail = requestState<BenchmarkResultsResponse>();
  readonly comparison = requestState<BenchmarkComparisonResponse>();
  readonly page = signal(0);
  readonly picked = signal<string[]>([]);
  readonly detailId = signal<string | null>(null);
  readonly view = signal<'detail' | 'compare' | null>(null);

  readonly canCompare = computed(() => this.picked().length >= COMPARE_MIN && this.picked().length <= COMPARE_MAX);

  /** Algorithms × experiments matrix of median times, algorithms in fixed order. */
  readonly matrix = computed(() => {
    const c = this.comparison.data();
    if (!c) return null;
    const algs = ALGORITHM_ORDER.filter((a) => c.experiments.some((e) => e.summaries.some((s) => s.algorithm === a)));
    return {
      algs: [...algs],
      rows: c.experiments.map((e) => ({
        exp: e,
        medians: algs.map((a) => e.summaries.find((s) => s.algorithm === a)?.medianTimeNs ?? null),
      })),
    };
  });

  readonly compareSpec = computed<ChartSpec | null>(() => {
    const m = this.matrix();
    if (!m) return null;
    const labels = m.rows.map((r) => `${shortId(r.exp.experimentId)}\n${r.exp.datasetName.slice(0, 18)}`);
    return (t) => ({
      grid: { top: 36, right: 16, bottom: 50, left: 60 },
      legend: { data: m.algs },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (v: unknown) => (v == null ? '—' : `${Number(v).toFixed(4)} ms`) },
      xAxis: { type: 'category', data: labels, ...axisStyle(t), splitLine: { show: false } },
      yAxis: { type: 'value', ...axisStyle(t, 'median ms') },
      series: m.algs.map((a, ai) => ({
        name: a,
        type: 'bar',
        barMaxWidth: 18,
        barGap: '15%',
        itemStyle: { color: seriesColor(t, a), borderRadius: [3, 3, 0, 0] },
        data: m.rows.map((r) => (r.medians[ai] == null ? null : +(r.medians[ai]! / 1e6).toFixed(5))),
      })),
    });
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.list.load(this.api.listBenchmarks(this.page(), 20));
  }

  goToPage(p: number): void {
    this.page.set(p);
    this.load();
  }

  isPicked(id: string): boolean {
    return this.picked().includes(id);
  }

  togglePick(j: BenchmarkStatusResponse): void {
    if (j.status !== 'COMPLETED') return;
    const cur = this.picked();
    if (cur.includes(j.experimentId)) this.picked.set(cur.filter((x) => x !== j.experimentId));
    else if (cur.length < COMPARE_MAX) this.picked.set([...cur, j.experimentId]);
  }

  clearPicked(): void {
    this.picked.set([]);
  }

  openDetail(j: BenchmarkStatusResponse): void {
    this.detailId.set(j.experimentId);
    this.view.set('detail');
    if (j.status === 'COMPLETED') this.detail.load(this.api.getBenchmarkResults(j.experimentId), { keepData: false });
    else this.detail.reset();
  }

  compare(): void {
    if (!this.canCompare()) return;
    this.view.set('compare');
    this.comparison.load(this.api.compareBenchmarks(this.picked()), { keepData: false });
  }

  selectedStatus(): BenchmarkStatusResponse | null {
    return this.list.data()?.data.find((j) => j.experimentId === this.detailId()) ?? null;
  }
}
