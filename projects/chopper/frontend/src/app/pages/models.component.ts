import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ApiError, ApiService } from '../core/api.service';
import { HistoryItem, MetricDto, ModelSummary } from '../core/models';
import { DisclaimerComponent, ErrorComponent, LoadingComponent, num, pct } from '../shared/ui';

@Component({
  selector: 'app-models',
  imports: [DatePipe, DisclaimerComponent, ErrorComponent, LoadingComponent],
  template: `
    <h1>Model Information</h1>
    <app-disclaimer />
    @if (loading()) { <app-loading /> }
    <app-error [error]="error()" />
    @if (!loading() && !models().length && !error()) { <p class="muted">The catalog is empty — the backend syncs it from the ML service at start-up.</p> }
    @for (m of models(); track m.name) {
      <div class="card" data-testid="model-card">
        <h2>{{ m.displayName }} <small>v{{ m.version }} {{ m.mandatory ? '· mandatory' : '· advanced' }} {{ m.defaultModel ? '· default model' : '' }}</small></h2>
        <div class="grid two">
          <table class="kv">
            <tr><th>Notebook</th><td>{{ m.notebook }}</td></tr>
            <tr><th>Trained at</th><td>{{ m.trainedAt | date: 'medium' }}</td></tr>
            <tr><th>Dataset</th><td>{{ m.trainingDatasetId }} (seed {{ m.randomSeed }})</td></tr>
            <tr><th>Decision threshold</th><td>{{ num(m.decisionThreshold, 2) }}</td></tr>
            <tr><th>Calibration</th><td>{{ m.calibrationMethod }}</td></tr>
            <tr><th>Explainer</th><td>{{ m.explainerKind }}</td></tr>
            <tr><th>Hyper-parameters</th><td><code>{{ m.hyperparameters }}</code></td></tr>
          </table>
          <table class="data">
            <thead><tr><th>Metric</th><th>CV (mean ± sd)</th><th>OOF validation</th><th>Test</th></tr></thead>
            <tbody>
              @for (k of keys; track k) {
                <tr><td>{{ k }}</td><td>{{ cv(m.metrics, k) }}</td><td>{{ val(m.metrics, 'validation_oof', k) }}</td><td>{{ val(m.metrics, 'test', k) }}</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    }
    <div class="card">
      <h2>Recent predictions (stored without raw health inputs by default)</h2>
      <table class="data">
        <thead><tr><th>ID</th><th>Time</th><th>Model</th><th>Class</th><th>Probability</th><th>Threshold</th></tr></thead>
        <tbody>
          @for (h of history(); track h.id) {
            <tr><td>{{ h.id }}</td><td>{{ h.createdAt | date: 'short' }}</td><td>{{ h.modelName }}</td><td>{{ h.predictedClass }}</td><td>{{ pct(h.probability) }}</td><td>{{ num(h.threshold, 2) }}</td></tr>
          } @empty { <tr><td colspan="6" class="muted">No predictions stored.</td></tr> }
        </tbody>
      </table>
    </div>
  `,
})
export class ModelsComponent implements OnInit {
  private readonly api = inject(ApiService);
  readonly models = signal<ModelSummary[]>([]);
  readonly history = signal<HistoryItem[]>([]);
  readonly loading = signal(true);
  readonly error = signal<ApiError | null>(null);
  readonly keys = ['roc_auc', 'pr_auc', 'accuracy', 'precision', 'recall', 'specificity', 'f1', 'brier'];
  readonly num = num;
  readonly pct = pct;

  cv(ms: MetricDto[], k: string): string {
    const m = ms.find((x) => x.split === 'cv' && x.metric === k);
    return m ? `${m.value.toFixed(3)} ± ${(m.std ?? 0).toFixed(3)}` : '–';
  }

  val(ms: MetricDto[], split: string, k: string): string {
    const m = ms.find((x) => x.split === split && x.metric === k);
    return m ? m.value.toFixed(3) : '–';
  }

  ngOnInit(): void {
    this.api.models().subscribe({
      next: (m) => { this.models.set(m); this.loading.set(false); },
      error: (e: ApiError) => { this.error.set(e); this.loading.set(false); },
    });
    this.api.history(0, 20).subscribe({ next: (p) => this.history.set(p.content), error: () => undefined });
  }
}
