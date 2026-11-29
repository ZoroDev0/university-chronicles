import { Component, OnInit, inject, signal } from '@angular/core';
import { ApiError, ApiService } from '../core/api.service';
import { ExperimentSummary, Json } from '../core/models';
import { DisclaimerComponent, ErrorComponent, LoadingComponent } from '../shared/ui';

@Component({
  selector: 'app-experiments',
  imports: [DisclaimerComponent, ErrorComponent, LoadingComponent],
  template: `
    <h1>Experiment Results</h1>
    <app-disclaimer />
    @if (loading()) { <app-loading /> }
    <app-error [error]="error()" />
    @for (e of experiments(); track e.key) {
      <div class="card" data-testid="experiment">
        <h2>{{ e.title }}</h2>
        @if (!e.available) { <p class="error">Not yet executed.</p> }
        <ul>@for (f of e.findings; track $index) { <li>{{ f }}</li> }</ul>
        <button class="secondary" (click)="toggle(e.key)">{{ details()[e.key] ? 'Hide' : 'Show' }} graph and protocol</button>
        @if (details()[e.key]; as d) {
          <p class="small"><strong>Protocol:</strong> {{ d.protocol ?? 'independent experiment, see notebook 12' }}</p>
          <img class="wide" [src]="api.graphUrl(d.graph_url)" [alt]="e.title" loading="lazy" />
        }
      </div>
    }
  `,
})
export class ExperimentsComponent implements OnInit {
  readonly api = inject(ApiService);
  readonly experiments = signal<ExperimentSummary[]>([]);
  readonly details = signal<Record<string, Json>>({});
  readonly loading = signal(true);
  readonly error = signal<ApiError | null>(null);

  ngOnInit(): void {
    this.api.experiments().subscribe({
      next: (e) => { this.experiments.set(e); this.loading.set(false); },
      error: (e: ApiError) => { this.error.set(e); this.loading.set(false); },
    });
  }

  toggle(key: string): void {
    if (this.details()[key]) {
      const { [key]: _, ...rest } = this.details();
      this.details.set(rest);
      return;
    }
    this.api.experiment(key).subscribe({
      next: (d) => this.details.set({ ...this.details(), [key]: d }),
      error: (e: ApiError) => this.error.set(e),
    });
  }
}
