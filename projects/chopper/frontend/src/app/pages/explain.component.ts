import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChartConfiguration } from 'chart.js';
import { ApiError, ApiService } from '../core/api.service';
import { Json, ModelSummary } from '../core/models';
import { ChartComponent } from '../shared/chart.component';
import { DisclaimerComponent, ErrorComponent, LoadingComponent, num } from '../shared/ui';

@Component({
  selector: 'app-explain',
  imports: [FormsModule, ChartComponent, DisclaimerComponent, ErrorComponent, LoadingComponent],
  template: `
    <h1>Explainable AI</h1>
    <app-disclaimer />
    <label class="field inline">
      <span>Model</span>
      <select [ngModel]="model()" (ngModelChange)="load($event)" data-testid="xai-model">
        @for (m of models(); track m.name) { <option [value]="m.name">{{ m.displayName }}</option> }
      </select>
    </label>
    @if (loading()) { <app-loading /> }
    <app-error [error]="error()" />
    @if (data(); as d) {
      <div class="grid two">
        <div class="card">
          <h2>Global importance — mean |SHAP| (test set)</h2>
          <app-chart [config]="importance()!" [height]="320" />
          <p class="small">Explainer: {{ d.shap.explainer }} · output space: {{ d.shap.output_space }} · base value {{ num(d.shap.base_value) }} · additivity error {{ d.shap.additivity_max_abs_error.toExponential(1) }}</p>
          <p class="muted small">{{ d.shap.note }}</p>
        </div>
        <div class="card">
          <h2>LIME vs SHAP (local agreement)</h2>
          <table class="data">
            <thead><tr><th>Case</th><th>SHAP top-3</th><th>LIME top-3</th><th>Overlap</th><th>Sign agreement</th></tr></thead>
            <tbody>
              @for (l of d.lime; track l.case) {
                <tr><td>{{ l.case }} (#{{ l.dataset_row }})</td><td>{{ l.shap_top3.join(', ') }}</td><td>{{ l.lime_top3.join(', ') }}</td><td>{{ l.top3_overlap }}/3</td><td>{{ (l.sign_agreement * 100).toFixed(0) }}%</td></tr>
              }
            </tbody>
          </table>
          @if (d.shap.top_interactions) {
            <h3>Strongest SHAP interactions</h3>
            <ul>@for (i of d.shap.top_interactions; track $index) { <li>{{ i.feature_a }} × {{ i.feature_b }}: {{ num(i.mean_abs_interaction, 4) }}</li> }</ul>
          }
        </div>
      </div>
      <div class="card">
        <h2>Local explanations of test patients</h2>
        @for (c of locals(); track c[0]) {
          <div class="local">
            <h3>{{ c[0].replace('_', ' ') }} — dataset row {{ c[1].dataset_row }} (actual {{ c[1].actual }}, predicted {{ c[1].predicted_class }}, probability {{ num(c[1].deployed_probability) }})</h3>
            <p>{{ c[1].text }}</p>
          </div>
        }
      </div>
      <div class="card">
        <h2>Explainability graphs</h2>
        <div class="gallery">
          @for (g of d.graphs; track g.path) {
            <figure><img [src]="api.graphUrl(g.url)" [alt]="g.caption" loading="lazy" /><figcaption>{{ g.caption }}</figcaption></figure>
          }
        </div>
      </div>
    }
  `,
})
export class ExplainComponent implements OnInit {
  readonly api = inject(ApiService);
  readonly models = signal<ModelSummary[]>([]);
  readonly model = signal<string>('');
  readonly data = signal<Json | null>(null);
  readonly loading = signal(false);
  readonly error = signal<ApiError | null>(null);
  readonly num = num;

  readonly locals = computed<[string, Json][]>(() => Object.entries(this.data()?.shap?.local_examples ?? {}));
  readonly importance = computed<ChartConfiguration | null>(() => {
    const gi = this.data()?.shap?.global_importance;
    if (!gi) return null;
    const entries = Object.entries(gi as Record<string, number>);
    return {
      type: 'bar',
      data: { labels: entries.map((e) => e[0]), datasets: [{ label: 'mean |SHAP|', data: entries.map((e) => e[1]), backgroundColor: '#3b7dd8' }] },
      options: { indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { title: { display: true, text: `mean |SHAP value| (${this.data()?.shap.output_space})` } } } },
    };
  });

  ngOnInit(): void {
    this.api.models().subscribe({
      next: (m) => {
        this.models.set(m);
        const def = m.find((x) => x.defaultModel) ?? m[0];
        if (def) this.load(def.name);
      },
      error: (e: ApiError) => this.error.set(e),
    });
  }

  load(name: string): void {
    this.model.set(name);
    this.loading.set(true);
    this.error.set(null);
    this.api.explain(name).subscribe({
      next: (d) => { this.data.set(d); this.loading.set(false); },
      error: (e: ApiError) => { this.error.set(e); this.loading.set(false); },
    });
  }
}
