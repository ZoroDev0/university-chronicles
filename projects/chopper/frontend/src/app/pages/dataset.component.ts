import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChartConfiguration } from 'chart.js';
import { forkJoin } from 'rxjs';
import { ApiError, ApiService } from '../core/api.service';
import { FEATURES, Json } from '../core/models';
import { ChartComponent } from '../shared/chart.component';
import { DisclaimerComponent, ErrorComponent, LoadingComponent, num, pct } from '../shared/ui';

@Component({
  selector: 'app-dataset',
  imports: [FormsModule, ChartComponent, DisclaimerComponent, ErrorComponent, LoadingComponent],
  template: `
    <h1>Dataset Explorer — Pima Indians Diabetes</h1>
    <app-disclaimer />
    @if (loading()) { <app-loading /> }
    <app-error [error]="error()" />
    @if (summary(); as s) {
      <div class="grid four">
        <div class="card stat"><span>Records</span><strong data-testid="rows">{{ s.rows }}</strong></div>
        <div class="card stat"><span>Diabetic (class 1)</span><strong>{{ s.class_counts['1'] }} ({{ pct(s.prevalence) }})</strong></div>
        <div class="card stat"><span>Train / test</span><strong>{{ s.split.train_rows }} / {{ s.split.test_rows }}</strong></div>
        <div class="card stat"><span>Duplicates</span><strong>{{ s.duplicates.exact_rows }}</strong></div>
      </div>
      <div class="grid two">
        <div class="card">
          <h2>Invalid zeros (treated as missing)</h2>
          <table class="data"><thead><tr><th>Feature</th><th>Zero count</th><th>%</th></tr></thead>
            <tbody>@for (z of zeros(); track z[0]) { <tr><td>{{ z[0] }}</td><td>{{ z[1] }}</td><td>{{ pct(z[1] / s.rows) }}</td></tr> }</tbody>
          </table>
          <p class="small">{{ s.duplicates.decision }}</p>
        </div>
        <div class="card">
          <h2>Distribution by outcome</h2>
          <select [ngModel]="feature()" (ngModelChange)="feature.set($event)" data-testid="hist-feature">
            @for (f of features; track f) { <option [value]="f">{{ f }}</option> }
          </select>
          <app-chart [config]="hist()!" [height]="280" />
        </div>
      </div>
      <div class="card">
        <h2>Descriptive statistics (raw data, zeros included)</h2>
        <div class="scroll"><table class="data">
          <thead><tr><th>Feature</th><th>Mean</th><th>SD</th><th>Min</th><th>Median</th><th>Max</th><th>Skewness</th></tr></thead>
          <tbody>@for (d of s.descriptive_statistics; track d.feature) {
            <tr><td>{{ d.feature }}</td><td>{{ num(d.mean, 2) }}</td><td>{{ num(d.std, 2) }}</td><td>{{ d.min }}</td><td>{{ d.median }}</td><td>{{ d.max }}</td><td>{{ num(d.skewness, 2) }}</td></tr>
          }</tbody>
        </table></div>
      </div>
    }
    @if (graphs(); as g) {
      <div class="card">
        <h2>The 12 mandatory graphs</h2>
        @for (m of g.mandatory; track m.number) {
          <div class="graph-row" data-testid="mandatory-graph">
            <img [src]="api.graphUrl(m.url)" [alt]="m.title" loading="lazy" />
            <div>
              <h3>Graph {{ m.number }} — {{ m.title }}</h3>
              <ol>@for (o of m.observations; track $index) { <li>{{ o }}</li> }</ol>
              <p class="muted small">Source: {{ m.notebook }}</p>
            </div>
          </div>
        }
        <h2>Additional graphs</h2>
        <div class="gallery">@for (a of g.additional; track a.file) { <figure><img [src]="api.graphUrl(a.url)" [alt]="a.file" loading="lazy" /><figcaption>{{ a.file }}</figcaption></figure> }</div>
      </div>
    }
  `,
})
export class DatasetComponent implements OnInit {
  readonly api = inject(ApiService);
  readonly features = FEATURES;
  readonly summary = signal<Json | null>(null);
  readonly graphs = signal<Json | null>(null);
  readonly feature = signal<string>('Glucose');
  readonly loading = signal(true);
  readonly error = signal<ApiError | null>(null);
  readonly pct = pct;
  readonly num = num;

  readonly zeros = computed<[string, number][]>(() => Object.entries(this.summary()?.invalid_zero_counts ?? {}));
  readonly hist = computed<ChartConfiguration | null>(() => {
    const h = (this.summary()?.histograms ?? []).find((x: Json) => x.feature === this.feature());
    if (!h) return null;
    const labels = h.counts_outcome_0.map((_: number, i: number) => `${(+h.bin_edges[i]).toFixed(1)}–${(+h.bin_edges[i + 1]).toFixed(1)}`);
    return {
      type: 'bar',
      data: { labels, datasets: [
        { label: 'Non-diabetic (0)', data: h.counts_outcome_0, backgroundColor: '#3b7dd8' },
        { label: 'Diabetic (1)', data: h.counts_outcome_1, backgroundColor: '#d9534f' },
      ] },
      options: { scales: { x: { stacked: true, title: { display: true, text: `${h.feature} (${h.unit})` } }, y: { stacked: true, title: { display: true, text: 'Patients' } } } },
    };
  });

  ngOnInit(): void {
    forkJoin({ s: this.api.datasetSummary(), g: this.api.datasetGraphs() }).subscribe({
      next: ({ s, g }) => { this.summary.set(s); this.graphs.set(g); this.loading.set(false); },
      error: (e: ApiError) => { this.error.set(e); this.loading.set(false); },
    });
  }
}
