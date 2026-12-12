import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { ContinueWatching, MovieDetail, MovieSummary, RatingSummary } from '../core/models';
import { HistoryService } from '../core/services/history.service';
import { MovieService } from '../core/services/movie.service';
import { ToastService, errorMessage } from '../core/services/ui.services';
import { WatchlistService } from '../core/services/watchlist.service';
import { IconComponent } from '../shared/icon.component';
import { MovieCardComponent } from '../shared/movie-card.component';
import { ClockPipe, RuntimePipe } from '../shared/pipes';
import { EmptyStateComponent, ErrorStateComponent } from '../shared/states.component';

@Component({
  selector: 'app-movie-details-page',
  imports: [IconComponent, RuntimePipe, ClockPipe, MovieCardComponent, ErrorStateComponent, EmptyStateComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './movie-details.page.html',
  styleUrl: './movie-details.page.scss',
})
export class MovieDetailsPage {
  private readonly movies = inject(MovieService);
  private readonly history = inject(HistoryService);
  private readonly watchlist = inject(WatchlistService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly title = inject(Title);

  readonly id = input.required<string>();

  protected readonly movie = signal<MovieDetail | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<{ title: string; message: string; retryable: boolean } | null>(null);
  protected readonly similar = signal<MovieSummary[] | null>(null);
  protected readonly rating = signal<RatingSummary | null>(null);
  protected readonly hoverStar = signal(0);
  protected readonly progress = signal<ContinueWatching | null>(null);
  protected readonly backdropFailed = signal(false);
  protected readonly posterFailed = signal(false);
  protected readonly saved = computed(() => {
    const m = this.movie();
    return m ? this.watchlist.has(m.id) : false;
  });
  protected readonly heroImage = computed(() => {
    const m = this.movie();
    if (!m) return null;
    if (m.backdropUrl && !this.backdropFailed()) return m.backdropUrl;
    return m.posterUrl && !this.posterFailed() ? m.posterUrl : null;
  });
  protected readonly posterOnlyHero = computed(() => {
    const m = this.movie();
    return !!m && this.heroImage() === m.posterUrl;
  });

  constructor() {
    effect(() => {
      const id = Number(this.id());
      untracked(() => this.load(id));
    });
  }

  protected load(id = Number(this.id())): void {
    this.loading.set(true);
    this.error.set(null);
    this.movie.set(null);
    this.similar.set(null);
    this.rating.set(null);
    this.progress.set(null);
    this.backdropFailed.set(false);
    this.posterFailed.set(false);

    this.movies.get(id).subscribe({
      next: (m) => {
        this.movie.set(m);
        this.loading.set(false);
        this.title.setTitle(`${m.title} · CINEMORA`);
      },
      error: (e) => {
        this.loading.set(false);
        const notFound = e instanceof HttpErrorResponse && e.status === 404;
        this.error.set(notFound
          ? { title: 'Title not found', message: 'This movie is not in the CINEMORA catalogue (it may have been removed).', retryable: false }
          : { title: 'Could not load this title', message: errorMessage(e), retryable: true });
      },
    });
    this.movies.similar(id, 12).subscribe({ next: (s) => this.similar.set(s), error: () => this.similar.set([]) });
    this.movies.rating(id).subscribe({ next: (r) => this.rating.set(r), error: () => undefined });
    this.history.continueWatching().subscribe({
      next: (list) => this.progress.set(list.find((c) => c.movie.id === id) ?? null),
      error: () => undefined,
    });
  }

  protected play(): void {
    const m = this.movie();
    if (m) void this.router.navigate(['/watch', m.id]);
  }

  protected trailer(): void {
    const m = this.movie();
    if (m) void this.router.navigate(['/trailer', m.id]);
  }

  protected toggleList(): void {
    const m = this.movie();
    if (!m) return;
    const wasSaved = this.saved();
    this.watchlist.toggle(m.id).subscribe({
      next: () => this.toast.success(wasSaved ? 'Removed from My List' : `Added “${m.title}” to My List`),
      error: (e) => this.toast.error(errorMessage(e)),
    });
  }

  protected rate(score: number): void {
    const m = this.movie();
    if (!m) return;
    this.movies.rate(m.id, score).subscribe({
      next: (r) => {
        this.rating.set(r);
        this.toast.success(`You rated “${m.title}” ${score}/5`);
      },
      error: (e) => this.toast.error(errorMessage(e)),
    });
  }
}
