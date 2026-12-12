import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { SeriesDetail } from '../core/models';
import { SeriesService } from '../core/services/catalog.services';
import { errorMessage } from '../core/services/ui.services';
import { IconComponent } from '../shared/icon.component';
import { RuntimePipe } from '../shared/pipes';
import { ErrorStateComponent, LoadingSpinnerComponent } from '../shared/states.component';

@Component({
  selector: 'app-series-details-page',
  imports: [IconComponent, RuntimePipe, LoadingSpinnerComponent, ErrorStateComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading()) {
      <div class="page"><app-loading-spinner /></div>
    } @else if (error()) {
      <div class="page">
        <app-error-state [title]="notFound() ? 'Series not found' : 'Could not load this series'" [message]="error()!" [retryable]="!notFound()" (retry)="load()" />
        <div class="center"><a class="btn btn-ghost" routerLink="/series"><app-icon name="arrow-left" /> All series</a></div>
      </div>
    } @else if (detail(); as d) {
      <section class="hero">
        <img [src]="d.series.backdropUrl ?? d.series.posterUrl" [class.poster]="!d.series.backdropUrl" alt="" />
        <div class="shade"></div>
        <div class="copy fade-up">
          <span class="eyebrow">Series</span>
          <h1>{{ d.series.title }}</h1>
          <div class="meta-line">
            <span class="star">★ {{ d.series.rating }}</span>
            <span>{{ d.series.startYear }}{{ d.series.endYear ? '–' + d.series.endYear : '–present' }}</span>
            <span class="badge">{{ d.series.contentRating }}</span>
            <span class="dot"></span><span>{{ d.series.genres.join(' · ') }}</span>
          </div>
          <p>{{ d.series.description }}</p>
          <div class="actions">
            @if (firstEpisode(); as ep) {
              <button type="button" class="btn btn-light btn-lg" (click)="playEpisode(ep.id)"><app-icon name="play" [filled]="true" /> Play S1:E1</button>
            }
          </div>
        </div>
      </section>

      <section class="episodes page">
        <div class="head">
          <h2>Episodes</h2>
          @if (d.seasons.length > 1) {
            <select class="input" [value]="seasonIndex()" (change)="seasonIndex.set(+$any($event.target).value)" aria-label="Season">
              @for (s of d.seasons; track s.id; let i = $index) { <option [value]="i">{{ s.title ?? 'Season ' + s.seasonNumber }}</option> }
            </select>
          } @else if (d.seasons.length === 1) {
            <span class="muted">{{ d.seasons[0].title ?? 'Season 1' }}</span>
          }
        </div>
        @if (currentSeason(); as season) {
          <ol>
            @for (ep of season.episodes; track ep.id) {
              <li>
                <button type="button" class="ep" (click)="playEpisode(ep.id)" [disabled]="!ep.playable">
                  <span class="num">{{ ep.episodeNumber }}</span>
                  <span class="thumb">
                    <img [src]="d.series.backdropUrl ?? d.series.posterUrl" alt="" loading="lazy" />
                    <span class="play"><app-icon name="play" [filled]="true" [size]="22" /></span>
                  </span>
                  <span class="text">
                    <span class="row"><strong>{{ ep.title }}</strong><span class="muted">{{ ep.durationMinutes | runtime }}</span></span>
                    @if (ep.description) { <span class="muted desc">{{ ep.description }}</span> }
                  </span>
                </button>
              </li>
            }
          </ol>
        }
      </section>
    }
  `,
  styleUrl: './series-details.page.scss',
})
export class SeriesDetailsPage {
  private readonly seriesService = inject(SeriesService);
  private readonly router = inject(Router);

  readonly id = input.required<string>();

  protected readonly detail = signal<SeriesDetail | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly notFound = signal(false);
  protected readonly seasonIndex = signal(0);
  protected readonly currentSeason = computed(() => this.detail()?.seasons[this.seasonIndex()] ?? null);
  protected readonly firstEpisode = computed(() => this.detail()?.seasons[0]?.episodes.find((e) => e.playable) ?? null);

  constructor() {
    effect(() => {
      this.id();
      untracked(() => this.load());
    });
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.seriesService.get(Number(this.id())).subscribe({
      next: (d) => {
        this.detail.set(d);
        this.seasonIndex.set(0);
        this.loading.set(false);
      },
      error: (e) => {
        this.loading.set(false);
        this.notFound.set(e instanceof HttpErrorResponse && e.status === 404);
        this.error.set(errorMessage(e));
      },
    });
  }

  protected playEpisode(id: number): void {
    void this.router.navigate(['/watch/episode', id]);
  }
}
