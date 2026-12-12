import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { EMPTY, catchError, exhaustMap, filter, forkJoin, map, of, timer } from 'rxjs';
import {
  AlgorithmType,
  ApiProblemError,
  BenchmarkResultsResponse,
  BenchmarkStatusResponse,
  PagedApiResponse,
} from '../../core/models/api.models';
import { ApiClientService } from '../../core/services/api-client.service';
import { ToastService } from '../../core/services/toast.service';
import { WorkspaceStateService } from '../../core/services/workspace-state.service';
import { fmtDateTime, fmtInt, fmtRelative, shortId } from '../../core/util/format';
import { requestState } from '../../core/util/request-state';
import { BenchmarkResultsComponent, isTerminal } from '../../shared/components/benchmark-results.component';
import { ProblemNoticeComponent } from '../../shared/components/problem-notice.component';
import { StatePanelComponent } from '../../shared/components/state-panel.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

export const POLL_INTERVAL_MS = 1500;
const BASELINE_MAX_V = 5000;

/** Replace or insert status rows by experimentId, newest first, keeping the list bounded. */
export function upsertStatuses(list: BenchmarkStatusResponse[], updates: BenchmarkStatusResponse[], limit = 12): BenchmarkStatusResponse[] {
  const byId = new Map(list.map((s) => [s.experimentId, s]));
  for (const u of updates) byId.set(u.experimentId, { ...byId.get(u.experimentId), ...u });
  return [...byId.values()].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '')).slice(0, limit);
}

@Component({
  selector: 'app-benchmark-center',
  standalone: true,
  imports: [FormsModule, RouterLink, LucideAngularModule, StatePanelComponent, StatusBadgeComponent, ProblemNoticeComponent, BenchmarkResultsComponent],
  templateUrl: './benchmark-center.component.html',
  styleUrl: './benchmark-center.component.scss',
})
export class BenchmarkCenterComponent {
  private readonly api = inject(ApiClientService);
  private readonly toast = inject(ToastService);
  readonly state = inject(WorkspaceStateService);

  readonly fmtInt = fmtInt;
  readonly fmtDateTime = fmtDateTime;
  readonly fmtRelative = fmtRelative;
  readonly shortId = shortId;
  readonly isTerminal = isTerminal;

  readonly allAlgorithms: AlgorithmType[] = ['DFS', 'BFS', 'DSU', 'BASELINE'];
  readonly selectedAlgorithms = signal<Set<AlgorithmType>>(new Set(['DFS', 'BFS', 'DSU']));
  warmup = 2;
  repetitions = 5;
  validate = true;

  readonly submitting = signal(false);
  readonly submitError = signal<ApiProblemError | null>(null);

  readonly queue = requestState<PagedApiResponse<BenchmarkStatusResponse>>();
  readonly jobs = signal<BenchmarkStatusResponse[]>([]);
  readonly pollErrors = signal<Record<string, ApiProblemError>>({});
  readonly selectedId = signal<string | null>(null);
  readonly results = requestState<BenchmarkResultsResponse>();

  readonly activeJobs = computed(() => this.jobs().filter((j) => !isTerminal(j.status)));
  readonly selectedJob = computed(() => this.jobs().find((j) => j.experimentId === this.selectedId()) ?? null);
  readonly baselineAllowed = computed(() => (this.state.activeDataset()?.nodeCount ?? Infinity) <= BASELINE_MAX_V);
  readonly plannedRuns = computed(() => this.selectedAlgorithms().size * this.repetitionsSafe());
  private readonly repetitionsSafe = signal(5);

  constructor() {
    this.loadQueue();
    // Poll only non-terminal experiments; exhaustMap guarantees no overlapping requests,
    // per-item catchError keeps one failing status from stopping the others.
    timer(POLL_INTERVAL_MS, POLL_INTERVAL_MS)
      .pipe(
        filter(() => typeof document === 'undefined' || document.visibilityState === 'visible'),
        exhaustMap(() => {
          const ids = this.activeJobs().map((j) => j.experimentId);
          if (!ids.length) return EMPTY;
          return forkJoin(
            ids.map((id) =>
              this.api.getBenchmarkStatus(id).pipe(
                map((s) => ({ id, s, err: null as ApiProblemError | null })),
                catchError((err: ApiProblemError) => of({ id, s: null, err }))
              )
            )
          );
        }),
        takeUntilDestroyed()
      )
      .subscribe((updates) => this.applyPoll(updates));
  }

  private applyPoll(updates: { id: string; s: BenchmarkStatusResponse | null; err: ApiProblemError | null }[]): void {
    const ok = updates.filter((u) => u.s).map((u) => u.s!);
    const errs = { ...this.pollErrors() };
    for (const u of updates) {
      if (u.err) errs[u.id] = u.err;
      else delete errs[u.id];
    }
    // A 404 means the experiment is gone (e.g. dataset deleted) — stop polling it.
    const gone = updates.filter((u) => u.err?.status === 404).map((u) => u.id);
    this.pollErrors.set(errs);
    const before = new Map(this.jobs().map((j) => [j.experimentId, j.status]));
    let next = upsertStatuses(this.jobs(), ok);
    if (gone.length) next = next.map((j) => (gone.includes(j.experimentId) ? { ...j, status: 'INTERRUPTED', errorMessage: 'Experiment no longer exists.' } : j));
    this.jobs.set(next);
    for (const s of ok) {
      if (!isTerminal(before.get(s.experimentId)) && isTerminal(s.status)) this.onFinished(s);
    }
  }

  private onFinished(s: BenchmarkStatusResponse): void {
    if (s.status === 'COMPLETED') {
      this.toast.show('success', 'Benchmark completed', `${s.datasetName} · ${s.completedMeasuredRuns} measured runs`);
    } else {
      this.toast.show('danger', `Benchmark ${s.status.toLowerCase()}`, s.errorMessage ?? s.datasetName);
    }
    if (this.selectedId() === s.experimentId) this.select(s.experimentId);
  }

  loadQueue(): void {
    this.queue.load(this.api.listBenchmarks(0, 12), {
      onSuccess: (res) => {
        this.jobs.set(upsertStatuses(this.jobs(), res.data));
        if (!this.selectedId()) {
          const latest = res.data.find((j) => j.status === 'COMPLETED');
          if (latest) this.select(latest.experimentId);
        }
      },
    });
  }

  toggleAlgorithm(a: AlgorithmType): void {
    const next = new Set(this.selectedAlgorithms());
    if (next.has(a)) next.delete(a);
    else next.add(a);
    this.selectedAlgorithms.set(next);
  }

  onReps(v: number): void {
    this.repetitionsSafe.set(Math.max(1, Math.min(50, Number(v) || 1)));
  }

  get configValid(): boolean {
    return (
      this.selectedAlgorithms().size > 0 &&
      Number.isInteger(this.warmup) && this.warmup >= 0 && this.warmup <= 10 &&
      Number.isInteger(this.repetitions) && this.repetitions >= 1 && this.repetitions <= 50 &&
      (!this.selectedAlgorithms().has('BASELINE') || this.baselineAllowed())
    );
  }

  start(): void {
    const ds = this.state.activeDataset();
    if (!ds || this.submitting() || !this.configValid) return;
    this.submitting.set(true);
    this.submitError.set(null);
    const algorithms = this.allAlgorithms.filter((a) => this.selectedAlgorithms().has(a));
    this.api
      .startBenchmark({ datasetId: ds.id, algorithms, warmupIterations: this.warmup, measuredRepetitions: this.repetitions, validateEveryRun: this.validate })
      .subscribe({
        next: (acc) => {
          this.submitting.set(false);
          // 202 Accepted: the run is queued, not finished — track it and let polling report progress.
          const placeholder: BenchmarkStatusResponse = {
            experimentId: acc.experimentId,
            datasetId: acc.datasetId,
            datasetName: ds.name,
            status: acc.status,
            completedMeasuredRuns: 0,
            totalPlannedMeasuredRuns: algorithms.length * this.repetitions,
            createdAt: acc.queuedAt,
          };
          this.jobs.set(upsertStatuses(this.jobs(), [placeholder]));
          this.selectedId.set(acc.experimentId);
          this.results.reset();
          this.toast.show('info', 'Benchmark queued', `${algorithms.join(', ')} · ${this.repetitions} repetitions`, 3000);
        },
        error: (err: ApiProblemError) => {
          this.submitting.set(false);
          this.submitError.set(err);
        },
      });
  }

  select(id: string): void {
    this.selectedId.set(id);
    const job = this.jobs().find((j) => j.experimentId === id);
    if (job && job.status === 'COMPLETED') this.results.load(this.api.getBenchmarkResults(id), { keepData: false });
    else this.results.reset();
  }

  progress(j: BenchmarkStatusResponse): number {
    if (!j.totalPlannedMeasuredRuns) return 0;
    return Math.min(100, (j.completedMeasuredRuns / j.totalPlannedMeasuredRuns) * 100);
  }
}
