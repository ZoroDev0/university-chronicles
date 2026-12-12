import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ContinueWatching, HistoryEntry } from '../core/models';
import { HistoryService } from '../core/services/history.service';
import { ConfirmService, ToastService, errorMessage } from '../core/services/ui.services';
import { IconComponent } from '../shared/icon.component';
import { CarouselItem, MovieCarouselComponent } from '../shared/movie-carousel.component';
import { ClockPipe, RuntimePipe, TimeAgoPipe } from '../shared/pipes';
import { EmptyStateComponent, ErrorStateComponent, LoadingSpinnerComponent } from '../shared/states.component';

@Component({
  selector: 'app-history-page',
  imports: [RouterLink, IconComponent, ClockPipe, RuntimePipe, TimeAgoPipe, MovieCarouselComponent,
    EmptyStateComponent, ErrorStateComponent, LoadingSpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <div class="page-header">
        <div>
          <span class="eyebrow">Activity</span>
          <h1>Watch history</h1>
          <p>Every viewing session, newest first. Unfinished titles appear in Continue Watching.</p>
        </div>
        @if (entries().length) {
          <button type="button" class="btn btn-danger" (click)="clear()"><app-icon name="trash" /> Clear history</button>
        }
      </div>
    </div>

    @if (continueItems().length) {
      <div class="cw"><app-movie-carousel title="Continue Watching" [items]="continueItems()" /></div>
    }

    <div class="page list">
      @if (loading()) {
        <app-loading-spinner />
      } @else if (error()) {
        <app-error-state [message]="error()!" (retry)="load()" />
      } @else if (entries().length === 0) {
        <app-empty-state icon="history" title="Nothing watched yet" message="Titles you play will show up here.">
          <a class="btn btn-primary" routerLink="/"><app-icon name="play" [filled]="true" /> Start watching</a>
        </app-empty-state>
      } @else {
        <ul>
          @for (h of entries(); track h.id) {
            <li>
              <a class="thumb" [routerLink]="['/movie', h.movie.id]">
                @if (h.movie.posterUrl) { <img [src]="h.movie.posterUrl" [alt]="h.movie.title" loading="lazy" /> }
              </a>
              <div class="text">
                <a [routerLink]="['/movie', h.movie.id]"><strong>{{ h.movie.title }}</strong></a>
                <span class="muted">{{ h.movie.releaseYear }} · {{ h.movie.durationMinutes | runtime }} · {{ h.movie.genres.slice(0, 2).join(', ') }}</span>
                <span class="when">
                  <app-icon name="clock" [size]="14" /> {{ h.watchedAt | timeAgo }}
                  @if (h.completed) { <span class="badge badge-ai">Finished</span> }
                  @else if (h.lastPositionSeconds > 0) { <span class="muted">· stopped at {{ h.lastPositionSeconds | clock }}</span> }
                </span>
              </div>
              <button type="button" class="btn btn-ghost btn-sm" (click)="play(h.movie.id)">
                <app-icon name="play" [filled]="true" /> {{ h.completed ? 'Watch again' : 'Resume' }}
              </button>
            </li>
          }
        </ul>
        @if (!last()) {
          <div class="more"><button type="button" class="btn btn-ghost" (click)="loadMore()">Load more</button></div>
        }
      }
    </div>
  `,
  styles: `
    .page:first-child { padding-bottom: 0; min-height: auto; }
    .cw { margin-top: 8px; }
    .list { padding-top: 10px; min-height: auto; }
    ul { list-style: none; padding: 0; margin: 0; max-width: 980px; }
    li { display: flex; align-items: center; gap: 18px; padding: 14px; border-radius: var(--radius); transition: background .15s; }
    li:hover { background: var(--surface); }
    .thumb { flex: none; width: 64px; aspect-ratio: 2/3; border-radius: 6px; overflow: hidden; background: var(--surface-2); }
    .thumb img { width: 100%; height: 100%; object-fit: cover; }
    .text { flex: 1; display: flex; flex-direction: column; gap: 3px; min-width: 0; font-size: .88rem; }
    .text strong { font-size: 1rem; }
    .when { display: flex; align-items: center; gap: 6px; color: var(--text-dim); font-size: .82rem; }
    .more { display: flex; justify-content: center; margin-top: 24px; }
  `,
})
export class HistoryPage {
  private readonly history = inject(HistoryService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly entries = signal<HistoryEntry[]>([]);
  protected readonly continueItems = signal<CarouselItem[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly last = signal(true);
  private page = 0;

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.page = 0;
    this.history.history(0, 30).subscribe({
      next: (p) => {
        this.entries.set(p.content);
        this.last.set(p.last);
        this.loading.set(false);
      },
      error: (e) => {
        this.loading.set(false);
        this.error.set(errorMessage(e, 'Could not load your history.'));
      },
    });
    this.history.continueWatching().subscribe({
      next: (list: ContinueWatching[]) => this.continueItems.set(list.map((c) => ({ movie: c.movie, progress: c.percent }))),
      error: () => this.continueItems.set([]),
    });
  }

  protected loadMore(): void {
    this.history.history(++this.page, 30).subscribe({
      next: (p) => {
        this.entries.update((list) => [...list, ...p.content]);
        this.last.set(p.last);
      },
      error: (e) => this.toast.error(errorMessage(e)),
    });
  }

  protected play(movieId: number): void {
    void this.router.navigate(['/watch', movieId]);
  }

  protected async clear(): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Clear watch history?',
      message: 'This permanently deletes your viewing log. Your resume positions in Continue Watching are kept.',
      confirmLabel: 'Clear history',
      danger: true,
    });
    if (!ok) return;
    this.history.clear().subscribe({
      next: () => {
        this.entries.set([]);
        this.last.set(true);
        this.toast.success('Watch history cleared');
      },
      error: (e) => this.toast.error(errorMessage(e)),
    });
  }
}
