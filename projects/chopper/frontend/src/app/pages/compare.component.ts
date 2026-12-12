import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ChartConfiguration } from 'chart.js';
import { ApiError, ApiService } from '../core/api.service';
import { Json } from '../core/models';
import { ChartComponent, MODEL_COLORS } from '../shared/chart.component';
import { DisclaimerComponent, ErrorComponent, LoadingComponent, num, pct } from '../shared/ui';

const NAMES: Record<string, string> = {
  logistic_regression: 'Logistic Regression', knn: 'K-Nearest Neighbors', decision_tree: 'Decision Tree',
  random_forest: 'Random Forest', xgboost: 'XGBoost', svm: 'Support Vector Machine',
};

@Component({
  selector: 'app-compare',
  imports: [ChartComponent, DisclaimerComponent, ErrorComponent, LoadingComponent],
  template: `
    <h1>Model Comparison</h1>
    <app-disclaimer />
    @if (loading()) { <app-loading /> }
    <app-error [error]="error()" />
    @if (data(); as d) {
      <div class="card">
        <h2>Held-out test set (n = 154), each model at its training-selected threshold</h2>
        <div class="scroll">
          <table class="data" data-testid="compare-table">
            <thead><tr><th>Model</th><th>Thr</th><th>Accuracy</th><th>Precision</th><th>Recall</th><th>Specificity</th><th>F1</th><th>ROC-AUC</th><th>PR-AUC</th><th>Brier</th><th>TP</th><th>FN</th><th>FP</th><th>TN</th></tr></thead>
            <tbody>
              @for (r of d.comparison.test_table; track r.model) {
                <tr [class.highlight]="r.model === d.selection.selected_display_name">
                  <td>{{ r.model }}</td><td>{{ num(r.threshold, 2) }}</td><td>{{ num(r.accuracy) }}</td><td>{{ num(r.precision) }}</td><td>{{ num(r.recall) }}</td>
                  <td>{{ num(r.specificity) }}</td><td>{{ num(r.F1) }}</td><td>{{ num(r['ROC-AUC']) }}</td><td>{{ num(r['PR-AUC']) }}</td><td>{{ num(r.Brier) }}</td>
                  <td>{{ r.TP }}</td><td>{{ r.FN }}</td><td>{{ r.FP }}</td><td>{{ r.TN }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        @if (d.comparison.missing_models.length) {
          <p class="error">Missing (not trained, not estimated): {{ d.comparison.missing_models.join(', ') }}</p>
        }
      </div>
      <div class="grid two">
        <div class="card"><app-chart [config]="roc()!" [height]="380" /></div>
        <div class="card"><app-chart [config]="bars()!" [height]="380" /></div>
      </div>
      <div class="card">
        <h2>Model selection (validation evidence only)</h2>
        <p>{{ d.selection.strategy }}. Selected: <strong data-testid="selected-model">{{ d.selection.selected_display_name }}</strong></p>
        <table class="data">
          <thead><tr><th>Model</th>@for (w of weightKeys(); track w) {<th>{{ w }} (w={{ d.selection.weights[w] }})</th>}<th>Composite</th></tr></thead>
          <tbody>
            @for (m of models(); track m) {
              <tr [class.highlight]="m === d.selection.selected_model">
                <td>{{ name(m) }}</td>
                @for (w of weightKeys(); track w) {<td>{{ num(d.selection.criteria[m][w]) }}</td>}
                <td><strong>{{ num(d.selection.composite[m], 4) }}</strong></td>
              </tr>
            }
          </tbody>
        </table>
        <h3>Sensitivity of the choice to the weights</h3>
        <ul>
          @for (s of sensitivity(); track s[0]) { <li>{{ s[0] }}: winner <strong>{{ s[1].winner }}</strong></li> }
        </ul>
      </div>
      <div class="card">
        <h2>Uncertainty — bootstrap 95% CI of test ROC-AUC</h2>
        <table class="data">
          <thead><tr><th>Model</th><th>ROC-AUC</th><th>95% CI</th></tr></thead>
          <tbody>
            @for (r of d.comparison.test_roc_auc_bootstrap_ci; track r.model) {
              <tr><td>{{ r.model }}</td><td>{{ num(r['test ROC-AUC']) }}</td><td>{{ num(r['95% CI low']) }} – {{ num(r['95% CI high']) }}</td></tr>
            }
          </tbody>
        </table>
        <h3>Training vs CV vs test ROC-AUC (overfitting)</h3>
        <table class="data">
          <thead><tr><th>Model</th><th>Train (full fit)</th><th>CV validation</th><th>Test</th><th>Train−test gap</th></tr></thead>
          <tbody>
            @for (r of d.comparison.train_cv_test_roc_auc; track r.model) {
              <tr><td>{{ r.model }}</td><td>{{ num(r['train (full fit)']) }}</td><td>{{ num(r['CV validation']) }}</td><td>{{ num(r.test) }}</td><td>{{ num(r['train (full fit)'] - r.test) }}</td></tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
})
export class CompareComponent implements OnInit {
  private readonly api = inject(ApiService);
  readonly data = signal<Json | null>(null);
  readonly loading = signal(true);
  readonly error = signal<ApiError | null>(null);
  readonly num = num;
  readonly pct = pct;
  name = (m: string) => NAMES[m] ?? m;

  readonly models = computed<string[]>(() => this.data()?.comparison.available_models ?? []);
  readonly weightKeys = computed<string[]>(() => Object.keys(this.data()?.selection.weights ?? {}));
  readonly sensitivity = computed<[string, Json][]>(() => Object.entries(this.data()?.selection.sensitivity_analysis ?? {}));

  readonly roc = computed<ChartConfiguration | null>(() => {
    const d = this.data();
    if (!d) return null;
    const datasets = this.models().map((m) => ({
      label: this.name(m),
      data: d.comparison.roc_curves[m].fpr.map((x: number, i: number) => ({ x, y: d.comparison.roc_curves[m].tpr[i] })),
      borderColor: MODEL_COLORS[m], backgroundColor: MODEL_COLORS[m], showLine: true, pointRadius: 0, borderWidth: 2,
    }));
    datasets.push({ label: 'Chance', data: [{ x: 0, y: 0 }, { x: 1, y: 1 }], borderColor: '#999', backgroundColor: '#999', showLine: true, pointRadius: 0, borderWidth: 1 });
    return {
      type: 'scatter', data: { datasets },
      options: {
        plugins: { title: { display: true, text: 'ROC curves — test set' } },
        scales: { x: { min: 0, max: 1, title: { display: true, text: 'False positive rate (1 − specificity)' } }, y: { min: 0, max: 1, title: { display: true, text: 'True positive rate (recall)' } } },
      },
    };
  });

  readonly bars = computed<ChartConfiguration | null>(() => {
    const d = this.data();
    if (!d) return null;
    const keys: [string, string][] = [['accuracy', 'Accuracy'], ['precision', 'Precision'], ['recall', 'Recall'], ['F1', 'F1'], ['ROC-AUC', 'ROC-AUC']];
    const byName = Object.fromEntries(Object.entries(NAMES).map(([k, v]) => [v, k]));
    return {
      type: 'bar',
      data: {
        labels: keys.map((k) => k[1]),
        datasets: d.comparison.test_table.map((r: Json) => ({ label: r.model, data: keys.map((k) => r[k[0]]), backgroundColor: MODEL_COLORS[byName[r.model]] })),
      },
      options: { plugins: { title: { display: true, text: 'Classification metrics — test set' } }, scales: { y: { min: 0, max: 1, title: { display: true, text: 'Score' } } } },
    };
  });

  ngOnInit(): void {
    this.api.compare().subscribe({
      next: (d) => { this.data.set(d); this.loading.set(false); },
      error: (e: ApiError) => { this.error.set(e); this.loading.set(false); },
    });
  }
}
