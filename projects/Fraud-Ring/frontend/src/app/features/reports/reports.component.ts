import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import {
  ApiProblemError,
  BenchmarkStatusResponse,
  PagedApiResponse,
  ReportDetail,
  ReportSummary,
} from '../../core/models/api.models';
import { ApiClientService, saveDownloadedFile } from '../../core/services/api-client.service';
import { ToastService } from '../../core/services/toast.service';
import { WorkspaceStateService } from '../../core/services/workspace-state.service';
import { fmtBytes, fmtDateTime, humanize, shortId } from '../../core/util/format';
import { requestState } from '../../core/util/request-state';
import { PagerComponent } from '../../shared/components/pager.component';
import { ProblemNoticeComponent } from '../../shared/components/problem-notice.component';
import { StatePanelComponent } from '../../shared/components/state-panel.component';

/** Exactly the values ReportService accepts (VALID_TYPES / VALID_FORMATS). */
export const REPORT_TYPES = ['COMPREHENSIVE', 'DATASET_PROFILE', 'BENCHMARK_REPORT', 'ALGORITHM_ANALYSIS', 'INCREMENTAL_STUDY'] as const;
export const REPORT_FORMATS = ['MARKDOWN', 'HTML', 'JSON', 'CSV'] as const;

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [FormsModule, LucideAngularModule, StatePanelComponent, PagerComponent, ProblemNoticeComponent],
  templateUrl: './reports.component.html',
  styleUrl: './reports.component.scss',
})
export class ReportsComponent {
  private readonly api = inject(ApiClientService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  readonly state = inject(WorkspaceStateService);

  /** ?id= query parameter opens a report directly (links from Overview). */
  readonly id = input<string | undefined>();

  readonly fmtDateTime = fmtDateTime;
  readonly fmtBytes = fmtBytes;
  readonly humanize = humanize;
  readonly shortId = shortId;
  readonly types = REPORT_TYPES;
  readonly formats = REPORT_FORMATS;

  readonly list = requestState<PagedApiResponse<ReportSummary>>();
  readonly detail = requestState<ReportDetail>();
  readonly benchmarks = requestState<PagedApiResponse<BenchmarkStatusResponse>>();
  readonly page = signal(0);
  readonly selectedId = signal<string | null>(null);

  title = '';
  reportType: (typeof REPORT_TYPES)[number] = 'COMPREHENSIVE';
  format: (typeof REPORT_FORMATS)[number] = 'MARKDOWN';
  datasetId: string | '' = '';
  experimentId: string | '' = '';
  readonly generating = signal(false);
  readonly generateError = signal<ApiProblemError | null>(null);
  readonly downloading = signal<string | null>(null);

  readonly datasetChoice = signal<string>('');
  readonly benchmarkOptions = computed(() =>
    (this.benchmarks.data()?.data ?? []).filter((b) => b.status === 'COMPLETED' && (!this.datasetChoice() || b.datasetId === this.datasetChoice()))
  );
  readonly payloadSize = computed(() => new Blob([this.detail.data()?.contentPayload ?? '']).size);

  constructor() {
    this.load();
    this.benchmarks.load(this.api.listBenchmarks(0, 100));
    effect(() => {
      const active = this.state.activeDatasetId();
      untracked(() => {
        if (!this.datasetId && active) {
          this.datasetId = active;
          this.datasetChoice.set(active);
        }
      });
    });
    effect(() => {
      const id = this.id();
      untracked(() => {
        if (id && id !== this.selectedId()) this.open(id);
      });
    });
  }

  load(): void {
    this.list.load(this.api.listReports(this.page(), 15));
  }

  goToPage(p: number): void {
    this.page.set(p);
    this.load();
  }

  onDataset(id: string): void {
    this.datasetChoice.set(id);
    if (this.experimentId && !this.benchmarkOptions().some((b) => b.experimentId === this.experimentId)) this.experimentId = '';
  }

  generate(): void {
    if (this.generating()) return;
    this.generating.set(true);
    this.generateError.set(null);
    this.api
      .generateReport({
        title: this.title.trim() || undefined,
        reportType: this.reportType,
        format: this.format,
        datasetId: this.datasetId || null,
        experimentId: this.experimentId || null,
      })
      .subscribe({
        next: (r) => {
          this.generating.set(false);
          this.toast.show('success', 'Report generated', r.title, 3000);
          this.page.set(0);
          this.load();
          this.selectedId.set(r.id);
          this.detail.set(r);
          this.router.navigate([], { queryParams: { id: r.id }, replaceUrl: true });
        },
        error: (err: ApiProblemError) => {
          this.generating.set(false);
          this.generateError.set(err);
        },
      });
  }

  open(id: string): void {
    this.selectedId.set(id);
    this.detail.load(this.api.getReport(id), { keepData: false });
    if (this.id() !== id) this.router.navigate([], { queryParams: { id }, replaceUrl: true });
  }

  close(): void {
    this.selectedId.set(null);
    this.detail.reset();
    this.router.navigate([], { queryParams: {}, replaceUrl: true });
  }

  download(r: ReportSummary): void {
    if (this.downloading()) return;
    this.downloading.set(r.id);
    this.api.downloadReport(r.id).subscribe({
      next: (file) => {
        saveDownloadedFile(file);
        this.downloading.set(null);
      },
      error: (err: ApiProblemError) => {
        this.downloading.set(null);
        this.toast.show('danger', 'Download failed', err.detail || err.title);
      },
    });
  }

  datasetName(id: string | null | undefined): string {
    if (!id) return '—';
    return this.state.datasets().find((d) => d.id === id)?.name ?? shortId(id);
  }
}
