import { Component, computed, inject, input, signal } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { ApiProblemError, BenchmarkResultsResponse, ExperimentStatus } from '../../core/models/api.models';
import { ApiClientService, saveDownloadedFile } from '../../core/services/api-client.service';
import { ToastService } from '../../core/services/toast.service';
import { fmtBytes, fmtDateTime, fmtDuration, fmtInt, humanize, shortId } from '../../core/util/format';
import { ALGORITHM_ORDER, axisStyle, seriesColor } from '../charts/chart-theme';
import { ChartSpec, EchartCanvasComponent } from './echart-canvas.component';
import { EpistemicNoticeComponent } from './epistemic-notice.component';
import { StatusBadgeComponent } from './status-badge.component';

export const TERMINAL_STATUSES: ExperimentStatus[] = ['COMPLETED', 'FAILED', 'INTERRUPTED'];
export function isTerminal(status: ExperimentStatus | string | null | undefined): boolean {
  return TERMINAL_STATUSES.includes(status as ExperimentStatus);
}

const algOrder = (a: string) => {
  const i = ALGORITHM_ORDER.indexOf(a as (typeof ALGORITHM_ORDER)[number]);
  return i < 0 ? 99 : i;
};

/** Read-only presentation of one persisted benchmark: summary statistics, per-run scatter, environment, CSV export. */
@Component({
  selector: 'app-benchmark-results',
  standalone: true,
  imports: [LucideAngularModule, EchartCanvasComponent, EpistemicNoticeComponent, StatusBadgeComponent],
  template: `
    @let r = results();
    <div class="br">
      <div class="br-head">
        <div class="stack-tight">
          <div class="row">
            <app-status [status]="r.status" />
            <span class="mono faint">{{ shortId(r.experimentId) }}</span>
            @if (r.correctnessVerified === true) { <span class="badge ok"><lucide-icon name="check" [size]="11" /> partitions verified</span> }
            @if (r.correctnessVerified === false) { <span class="badge bad">correctness failed</span> }
          </div>
          <span class="muted small">{{ r.datasetName }} · {{ r.projectionMode }} · completed {{ fmtDateTime(r.completedAt) }}</span>
        </div>
        <span class="spacer"></span>
        <button type="button" class="btn btn-sm" (click)="downloadCsv()" [disabled]="downloading()">
          @if (downloading()) { <span class="spinner"></span> } @else { <lucide-icon name="download" [size]="13" /> }
          Raw runs CSV
        </button>
      </div>

      <div class="br-facts">
        <div><span class="label">Repetitions</span><span class="mono">{{ cfg('warmupIterations') }} warm-up · {{ cfg('measuredRepetitions') }} measured</span></div>
        <div><span class="label">Database load</span><span class="mono">{{ fmtDuration(r.dbLoadTimeNs) }}</span></div>
        <div><span class="label">Graph build</span><span class="mono">{{ fmtDuration(r.graphBuildTimeNs) }}</span></div>
        <div><span class="label">Components</span><span class="mono">{{ fmtInt(r.componentCount) }} · largest {{ fmtInt(r.largestComponentSize) }}</span></div>
      </div>

      @if (summaries().length) {
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th scope="col">Algorithm</th><th scope="col" class="num">n</th><th scope="col" class="num">Median</th><th scope="col" class="num">IQR</th>
                <th scope="col" class="num hide-sm">Min</th><th scope="col" class="num hide-sm">p95</th><th scope="col" class="num hide-md">Max</th>
                <th scope="col" class="num hide-md">Memory (median)</th><th scope="col">Correct</th>
              </tr>
            </thead>
            <tbody>
              @for (s of summaries(); track s.algorithm) {
                <tr>
                  <td><span class="row nowrap"><span class="swatch" [style.background]="'var(--series-' + s.algorithm.toLowerCase() + ')'"></span><span class="mono">{{ s.algorithm }}</span></span></td>
                  <td class="num">{{ s.measuredCount }}</td>
                  <td class="num strong">{{ fmtDuration(s.medianTimeNs) }}</td>
                  <td class="num">{{ fmtDuration(s.iqrTimeNs) }}</td>
                  <td class="num hide-sm">{{ fmtDuration(s.minTimeNs) }}</td>
                  <td class="num hide-sm">{{ fmtDuration(s.p95TimeNs) }}</td>
                  <td class="num hide-md">{{ fmtDuration(s.maxTimeNs) }}</td>
                  <td class="num hide-md">{{ (s.medianAllocatedBytes ?? null) !== null ? fmtBytes(s.medianAllocatedBytes) : fmtBytes(s.estimatedStructureBytes) }} <span class="faint">{{ humanize(s.memoryMeasurementMethod) }}</span></td>
                  <td>{{ s.allCorrect ? '✓' : '✕' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      @if (scatterSpec(); as spec) {
        <div class="br-chart">
          <span class="label">Measured runs — algorithm time per repetition (warm-ups excluded)</span>
          <app-chart [spec]="spec" [height]="260" ariaLabel="Execution time of each measured repetition per algorithm" />
        </div>
      }

      @if (envRows().length) {
        <details class="br-env">
          <summary>Environment ({{ envRows().length }} fields)</summary>
          <dl class="spec cols">
            @for (e of envRows(); track e.key) { <dt>{{ e.key }}</dt><dd class="mono break">{{ e.value }}</dd> }
          </dl>
        </details>
      }
      <app-epistemic-notice [text]="r.epistemicNotice" />
    </div>
  `,
  styles: `
    .br { display: flex; flex-direction: column; gap: var(--sp-4); }
    .br-head { display: flex; align-items: center; gap: var(--sp-3); flex-wrap: wrap; }
    .stack-tight { display: flex; flex-direction: column; gap: 4px; }
    .br-facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); border: 1px solid var(--line-faint); border-radius: var(--r-2); }
    .br-facts > div { display: flex; flex-direction: column; gap: 4px; padding: 10px 14px; border-right: 1px solid var(--line-faint); font-size: var(--fs-sm); }
    .br-chart { display: flex; flex-direction: column; gap: 8px; }
    .strong { color: var(--ink); font-weight: 500; }
    .br-env summary { cursor: pointer; color: var(--ink-2); font-size: var(--fs-sm); }
    .br-env .spec { margin-top: var(--sp-3); }
  `,
})
export class BenchmarkResultsComponent {
  private readonly api = inject(ApiClientService);
  private readonly toast = inject(ToastService);
  readonly results = input.required<BenchmarkResultsResponse>();

  readonly fmtDuration = fmtDuration;
  readonly fmtInt = fmtInt;
  readonly fmtBytes = fmtBytes;
  readonly fmtDateTime = fmtDateTime;
  readonly humanize = humanize;
  readonly shortId = shortId;
  readonly downloading = signal(false);

  readonly summaries = computed(() => [...this.results().summaries].sort((a, b) => algOrder(a.algorithm) - algOrder(b.algorithm)));

  readonly envRows = computed(() =>
    Object.entries(this.results().environmentMetadata ?? {}).map(([key, v]) => ({
      key,
      value: key.toLowerCase().includes('bytes') && typeof v === 'number' ? fmtBytes(v) : typeof v === 'object' ? JSON.stringify(v) : String(v),
    }))
  );

  readonly scatterSpec = computed<ChartSpec | null>(() => {
    const runs = this.results().rawRuns.filter((r) => !r.warmup);
    if (!runs.length) return null;
    const algs = [...new Set(runs.map((r) => r.algorithm))].sort((a, b) => algOrder(a) - algOrder(b));
    return (t) => ({
      grid: { top: 52, right: 16, bottom: 44, left: 60 },
      legend: { data: algs },
      tooltip: { trigger: 'item', formatter: (p: unknown) => {
        const d = p as { seriesName: string; value: [number, number] };
        return `${d.seriesName} · rep ${d.value[0]}<br/>${fmtDuration(d.value[1] * 1e6)}`;
      } },
      xAxis: { type: 'value', minInterval: 1, ...axisStyle(t, 'repetition'), nameLocation: 'middle', nameGap: 26, splitLine: { show: false } },
      yAxis: { type: 'value', ...axisStyle(t, 'ms'), scale: true },
      series: algs.map((a) => ({
        name: a,
        type: 'scatter',
        symbolSize: 8,
        itemStyle: { color: seriesColor(t, a), borderColor: t.surface, borderWidth: 1.5 },
        data: runs.filter((r) => r.algorithm === a).map((r) => [r.repetitionNumber, +(r.executionTimeNs / 1e6).toFixed(5)]),
      })),
    });
  });

  cfg(key: string): string {
    const v = this.results().configuration?.[key];
    return v === undefined || v === null ? '—' : String(v);
  }

  downloadCsv(): void {
    if (this.downloading()) return;
    this.downloading.set(true);
    this.api.downloadBenchmarkCsv(this.results().experimentId).subscribe({
      next: (file) => {
        saveDownloadedFile(file);
        this.downloading.set(false);
      },
      error: (err: ApiProblemError) => {
        this.downloading.set(false);
        this.toast.show('danger', 'CSV export failed', err.detail || err.title);
      },
    });
  }
}
