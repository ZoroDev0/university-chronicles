import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import {
  ApiProblemError,
  ComponentSummaryDto,
  DatasetComponentAnalytics,
  ExperimentDetail,
  GraphNodeDto,
  GraphSummary,
  PagedApiResponse,
  ValidationSummaryDto,
} from '../../core/models/api.models';
import { ApiClientService } from '../../core/services/api-client.service';
import { WorkspaceStateService } from '../../core/services/workspace-state.service';
import { fmtDateTime, fmtInt, fmtNum, fmtPercent, humanize, shortId } from '../../core/util/format';
import { requestState } from '../../core/util/request-state';
import { axisStyle } from '../../shared/charts/chart-theme';
import { ChartSpec, EchartCanvasComponent } from '../../shared/components/echart-canvas.component';
import { componentHue } from '../../shared/components/cytoscape-graph.component';
import { EpistemicNoticeComponent } from '../../shared/components/epistemic-notice.component';
import { PagerComponent } from '../../shared/components/pager.component';
import { ProblemNoticeComponent } from '../../shared/components/problem-notice.component';
import { StatePanelComponent } from '../../shared/components/state-panel.component';

@Component({
  selector: 'app-components',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    LucideAngularModule,
    StatePanelComponent,
    PagerComponent,
    EchartCanvasComponent,
    ProblemNoticeComponent,
    EpistemicNoticeComponent,
  ],
  templateUrl: './components.component.html',
  styleUrl: './components.component.scss',
})
export class ComponentsComponent {
  private readonly api = inject(ApiClientService);
  private readonly router = inject(Router);
  readonly state = inject(WorkspaceStateService);

  readonly summary = requestState<GraphSummary>();
  readonly experiment = requestState<ExperimentDetail>();
  readonly analytics = requestState<DatasetComponentAnalytics>();
  readonly list = requestState<PagedApiResponse<ComponentSummaryDto>>();
  readonly members = requestState<PagedApiResponse<GraphNodeDto>>();
  readonly validation = requestState<ValidationSummaryDto>();

  readonly fmtInt = fmtInt;
  readonly fmtNum = fmtNum;
  readonly fmtPercent = fmtPercent;
  readonly fmtDateTime = fmtDateTime;
  readonly humanize = humanize;
  readonly shortId = shortId;

  minSize = 1;
  readonly page = signal(0);
  readonly selectedRank = signal<number | null>(null);
  readonly selected = computed(() => this.list.data()?.data.find((c) => c.componentRank === this.selectedRank()) ?? null);
  readonly experimentId = computed(() => this.summary.data()?.latestVerifiedExperimentId ?? null);

  readonly bucketSpec = computed<ChartSpec | null>(() => {
    const buckets = this.analytics.data()?.sizeDistributionBuckets ?? [];
    if (!buckets.length) return null;
    return (t) => ({
      grid: { top: 16, right: 12, bottom: 30, left: 44 },
      legend: { show: false },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (p: unknown) => {
          const item = (p as { dataIndex: number }[])[0];
          const b = buckets[item.dataIndex];
          return `size ${b.bucket}<br/>${fmtInt(Number(b.component_count))} components · ${fmtInt(Number(b.vertex_sum))} vertices`;
        },
      },
      xAxis: { type: 'category', data: buckets.map((b) => b.bucket), ...axisStyle(t, '|C|'), splitLine: { show: false } },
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

  constructor() {
    effect(() => {
      const id = this.state.activeDatasetId();
      untracked(() => this.loadAll(id));
    });
  }

  loadAll(id: string | null = this.state.activeDatasetId()): void {
    this.selectedRank.set(null);
    this.members.reset();
    this.validation.reset();
    this.experiment.reset();
    this.page.set(0);
    if (!id) {
      this.summary.reset();
      this.analytics.reset();
      this.list.reset();
      return;
    }
    this.summary.load(this.api.getGraphSummary(id), {
      keepData: false,
      onSuccess: (s) => {
        if (s.latestVerifiedExperimentId) {
          this.experiment.load(this.api.getExperiment(s.latestVerifiedExperimentId), { keepData: false });
          this.loadList();
          this.analytics.load(this.api.getDatasetComponentAnalytics(id), { keepData: false });
        } else {
          this.list.reset();
          this.analytics.reset();
        }
      },
    });
  }

  loadList(): void {
    const id = this.state.activeDatasetId();
    if (!id) return;
    this.list.load(this.api.listComponents(id, { minSize: Math.max(1, this.minSize || 1), page: this.page(), size: 25 }));
  }

  onMinSize(): void {
    this.page.set(0);
    this.loadList();
  }

  goToPage(p: number): void {
    this.page.set(p);
    this.loadList();
  }

  select(rank: number, page = 0): void {
    const id = this.state.activeDatasetId();
    if (!id) return;
    this.selectedRank.set(rank);
    this.members.load(this.api.listComponentMembers(id, rank, page, 50), { keepData: page > 0 });
  }

  revalidate(): void {
    const exp = this.experimentId();
    if (!exp || this.validation.loading()) return;
    this.validation.load(this.api.revalidateExperiment(exp), { keepData: false });
  }

  openInExplorer(rank: number): void {
    this.router.navigate(['/app/explorer'], { queryParams: { component: rank } });
  }

  openVertex(externalId: string): void {
    this.router.navigate(['/app/explorer'], { queryParams: { node: externalId } });
  }

  hue(rank: number): string | null {
    return componentHue(rank, this.state.theme());
  }

  configEntries(e: ExperimentDetail): { key: string; value: string }[] {
    const cfg = e.configuration ?? {};
    return Object.entries(cfg).map(([key, v]) => ({ key, value: typeof v === 'object' ? JSON.stringify(v) : String(v) }));
  }

  problem(): ApiProblemError | null {
    return this.validation.error();
  }
}
