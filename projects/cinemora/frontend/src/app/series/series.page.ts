import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeriesSummary } from '../core/models';
import { SeriesService } from '../core/services/catalog.services';
import { errorMessage } from '../core/services/ui.services';
import { IconComponent } from '../shared/icon.component';
import { EmptyStateComponent, ErrorStateComponent, LoadingSpinnerComponent } from '../shared/states.component';

@Component({
  selector: 'app-series-page',
  imports: [RouterLink, IconComponent, LoadingSpinnerComponent, ErrorStateComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading()) {
      <div class="page"><app-loading-spinner label="Loading series…" /></div>
    } @else if (error()) {
      <div class="page"><app-error-state [message]="error()!" (retry)="load()" /></div>
    } @else if (series().length === 0) {
      <div class="page"><app-empty-state icon="tv" title="No series yet" message="Series will appear here once they are added to the catalogue." /></div>
    } @else {
      @if (spotlight(); as s) {
        <section class="spot">
          <img [src]="s.backdropUrl ?? s.posterUrl" [class.poster]="!s.backdropUrl" alt="" />
          <div class="shade"></div>
          <div class="copy fade-up">
            <span class="eyebrow">Series spotlight</span>
            <h1>{{ s.title }}</h1>
            <div class="meta-line">
              <span class="star">★ {{ s.rating }}</span><span>{{ s.startYear }}</span><span class="dot"></span>
              <span>{{ s.seasonCount }} {{ s.seasonCount === 1 ? 'Season' : 'Seasons' }}</span>
              <span class="badge">{{ s.contentRating }}</span>
            </div>
            <p>{{ s.description }}</p>
            <a class="btn btn-light btn-lg" [routerLink]="['/series', s.id]"><app-icon name="play" [filled]="true" /> Episodes &amp; info</a>
          </div>
        </section>
      }
      <div class="page list">
        <h2>All Series</h2>
        <div class="grid">
          @for (s of series(); track s.id) {
            <a class="card" [routerLink]="['/series', s.id]">
              <div class="art"><img [src]="s.posterUrl" [alt]="s.title + ' poster'" loading="lazy" /></div>
              <div class="meta">
                <strong>{{ s.title }}</strong>
                <span>{{ s.startYear }} · {{ s.genres.slice(0, 2).join(' · ') }}</span>
                <span class="muted">{{ s.language }} · {{ s.contentRating }}</span>
              </div>
            </a>
          }
        </div>
      </div>
    }
  `,
  styleUrl: './series.page.scss',
})
export class SeriesPage {
  private readonly seriesService = inject(SeriesService);

  protected readonly series = signal<SeriesSummary[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly spotlight = computed(() => this.series().find((s) => s.featured && s.backdropUrl) ?? this.series()[0]);

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.seriesService.list().subscribe({
      next: (s) => {
        this.series.set(s);
        this.loading.set(false);
      },
      error: (e) => {
        this.loading.set(false);
        this.error.set(errorMessage(e, 'Could not load series.'));
      },
    });
  }
}
