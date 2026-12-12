import { Component, computed, effect, inject, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { of } from 'rxjs';
import {
  BenchmarkResultsResponse,
  BenchmarkStatusResponse,
  DatasetComponentAnalytics,
  OverviewAnalytics,
  PagedApiResponse,
  QualityReportResponse,
  ReportSummary,
} from '../../core/models/api.models';
import { ApiClientService } from '../../core/services/api-client.service';
import { ConnectionService } from '../../core/services/connection.service';
import { WorkspaceStateService } from '../../core/services/workspace-state.service';
import { fmtDateTime, fmtDuration, fmtInt, fmtPercent, fmtRelative, humanize, shortId } from '../../core/util/format';
import { requestState } from '../../core/util/request-state';
import { ALGORITHM_ORDER, axisStyle } from '../../shared/charts/chart-theme';
import { ChartSpec, EchartCanvasComponent } from '../../shared/components/echart-canvas.component';
import { EpistemicNoticeComponent } from '../../shared/components/epistemic-notice.component';
import { StatePanelComponent } from '../../shared/components/state-panel.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-overview',
  standalone: true,
  imports: [RouterLink, LucideAngularModule, EchartCanvasComponent, StatePanelComponent, StatusBadgeComponent, EpistemicNoticeComponent],
  templateUrl: './overview.component.html',
  styleUrl: './overview.component.scss',
})
export class OverviewComponent {
  private readonly api = inject(ApiClientService);
  readonly state = inject(WorkspaceStateService);
  readonly conn = inject(ConnectionService);

  readonly overview = requestState<OverviewAnalytics>();
  readonly benchmarks = requestState<PagedApiResponse<BenchmarkStatusResponse>>();
  readonly latestBench = requestState<BenchmarkResultsResponse | null>();
  readonly reports = requestState<PagedApiResponse<ReportSummary>>();
  readonly activeComponents = requestState<DatasetComponentAnalytics>();
  readonly activeQuality = requestState<QualityReportResponse>();

  readonly fmtInt = fmtInt;
  readonly fmtDateTime = fmtDateTime;
  readonly fmtRelative = fmtRelative;
  readonly fmtDuration = fmtDuration;
  readonly fmtPercent = fmtPercent;
  readonly humanize = humanize;
  readonly shortId = shortId;

  readonly recentDatasets = computed(() => this.state.datasets().slice(0, 5));

  readonly distributionSpec = computed<ChartSpec | null>(() => {
    const buckets = this.activeComponents.data()?.sizeDistributionBuckets ?? [];
    if (!buckets.length) return null;
    return (t) => ({
      grid: { top: 16, right: 12, bottom: 30, left: 44 },
      legend: { show: false },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      xAxis: { type: 'category', data: buckets.map((b) => b.bucket), ...axisStyle(t), splitLine: { show: false } },
      yAxis: { type: 'value', minInterval: 1, ...axisStyle(t) },
      series: [
        {
          name: 'Components',
          type: 'bar',
          barMaxWidth: 28,
          itemStyle: { color: t.accent, borderRadius: [3, 3, 0, 0] },
          data: buckets.map((b) => Number(b.component_count)),
        },
      ],
    });
  });

  /** Median algorithm time from the most recent *completed* benchmark (real persisted runs). */
  readonly latestBenchRows = computed(() => {
    const res = this.latestBench.data();
    if (!res) return [];
    const order = (a: string) => ALGORITHM_ORDER.indexOf(a as (typeof ALGORITHM_ORDER)[number]);
    const rows = [...res.summaries].sort((a, b) => order(a.algorithm) - order(b.algorithm));
    const max = Math.max(...rows.map((r) => r.medianTimeNs), 1);
    return rows.map((r) => ({ ...r, share: r.medianTimeNs / max }));
  });

  constructor() {
    this.loadGlobal();
    effect(() => {
      const id = this.state.activeDatasetId();
      untracked(() => this.loadActive(id));
    });
  }

  loadGlobal(): void {
    this.overview.load(this.api.getOverviewAnalytics());
    this.reports.load(this.api.listReports(0, 5));
    this.benchmarks.load(this.api.listBenchmarks(0, 6), {
      onSuccess: (page) => {
        const completed = page.data.find((b) => b.status === 'COMPLETED');
        this.latestBench.load(completed ? this.api.getBenchmarkResults(completed.experimentId) : of(null));
      },
    });
  }

  loadActive(id: string | null): void {
    if (!id) {
      this.activeComponents.reset();
      this.activeQuality.reset();
      return;
    }
    this.activeComponents.load(this.api.getDatasetComponentAnalytics(id), { keepData: false });
    this.activeQuality.load(this.api.getQualityReport(id), { keepData: false });
  }

  refresh(): void {
    this.loadGlobal();
    this.loadActive(this.state.activeDatasetId());
    this.state.refreshDatasets();
  }

  seriesVar(algorithm: string): string {
    return `var(--series-${algorithm.toLowerCase()})`;
  }
}
