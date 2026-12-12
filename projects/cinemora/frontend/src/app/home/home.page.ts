import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable, map } from 'rxjs';
import { ContinueWatching, MovieSummary, SeriesSummary } from '../core/models';
import { SeriesService } from '../core/services/catalog.services';
import { HistoryService } from '../core/services/history.service';
import { MovieService } from '../core/services/movie.service';
import { ToastService, errorMessage } from '../core/services/ui.services';
import { HeroBannerComponent } from '../shared/hero-banner.component';
import { IconComponent } from '../shared/icon.component';
import { CarouselItem, MovieCarouselComponent } from '../shared/movie-carousel.component';
import { ErrorStateComponent } from '../shared/states.component';

interface Row {
  key: string;
  title: string;
  subtitle?: string;
  ranked?: boolean;
  removable?: boolean;
  seeAll?: { link: string; params?: Record<string, string> };
  loading: boolean;
  failed: boolean;
  items: CarouselItem[];
}

@Component({
  selector: 'app-home-page',
  imports: [HeroBannerComponent, MovieCarouselComponent, ErrorStateComponent, RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.page.html',
  styleUrl: './home.page.scss',
})
export class HomePage {
  private readonly movies = inject(MovieService);
  private readonly history = inject(HistoryService);
  private readonly seriesService = inject(SeriesService);
  private readonly toast = inject(ToastService);

  protected readonly featured = signal<MovieSummary[]>([]);
  protected readonly featuredLoading = signal(true);
  protected readonly rows = signal<Row[]>([]);
  protected readonly series = signal<SeriesSummary[]>([]);
  protected readonly visibleRows = computed(() => this.rows().filter((r) => r.loading || r.items.length > 0));
  protected readonly offline = computed(
    () => !this.featuredLoading() && this.featured().length === 0 && this.rows().length > 0 && this.rows().every((r) => r.failed),
  );

  constructor() {
    this.load();
  }

  protected load(): void {
    this.featuredLoading.set(true);
    this.movies.featured().subscribe({
      next: (list) => {
        this.featured.set(list);
        this.featuredLoading.set(false);
      },
      error: () => this.featuredLoading.set(false),
    });

    const toItems = (list: MovieSummary[]): CarouselItem[] => list.map((movie) => ({ movie }));
    const definitions: [Omit<Row, 'loading' | 'failed' | 'items'>, Observable<CarouselItem[]>][] = [
      [
        { key: 'continue', title: 'Continue Watching', removable: true, seeAll: { link: '/history' } },
        this.history.continueWatching().pipe(map((list: ContinueWatching[]) =>
          list.map((c) => ({ movie: c.movie, progress: c.percent })))),
      ],
      [
        { key: 'picks', title: 'Top Picks for You' },
        this.movies.recommendations(18).pipe(map((p) => {
          this.patch('picks', { subtitle: p.basedOn.length ? `Because you watched ${p.basedOn.join(', ')}` : 'Popular with viewers like you' });
          return toItems(p.movies);
        })),
      ],
      [{ key: 'trending', title: 'Trending Now', ranked: true }, this.movies.trending(10).pipe(map(toItems))],
      [{ key: 'popular', title: 'Popular on CINEMORA', seeAll: { link: '/movies', params: { sort: 'popularity,desc' } } }, this.movies.popular(20).pipe(map(toItems))],
      [{ key: 'action', title: 'Action Movies', seeAll: { link: '/movies', params: { genre: 'action' } } },
        this.movies.list({ genre: 'action', size: 20 }).pipe(map((p) => toItems(p.content)))],
      [{ key: 'scifi', title: 'Sci-Fi Movies', seeAll: { link: '/movies', params: { genre: 'sci-fi' } } },
        this.movies.list({ genre: 'sci-fi', size: 20 }).pipe(map((p) => toItems(p.content)))],
      [{ key: 'recent', title: 'Recently Added', seeAll: { link: '/movies', params: { sort: 'created,desc' } } }, this.movies.recent(20).pipe(map(toItems))],
      [{ key: 'animation', title: 'Animated Adventures', seeAll: { link: '/movies', params: { genre: 'animation' } } },
        this.movies.list({ genre: 'animation', size: 20 }).pipe(map((p) => toItems(p.content)))],
    ];

    this.rows.set(definitions.map(([def]) => ({ ...def, loading: true, failed: false, items: [] })));
    for (const [def, source] of definitions) {
      source.subscribe({
        next: (items) => this.patch(def.key, { items, loading: false }),
        error: () => this.patch(def.key, { loading: false, failed: true }),
      });
    }

    this.seriesService.list().subscribe({ next: (s) => this.series.set(s), error: () => this.series.set([]) });
  }

  protected removeFromContinue(movie: MovieSummary): void {
    const row = this.rows().find((r) => r.key === 'continue');
    const before = row?.items ?? [];
    this.patch('continue', { items: before.filter((i) => i.movie.id !== movie.id) });
    this.history.removeFromContinueWatching(movie.id).subscribe({
      next: () => this.toast.info(`Removed “${movie.title}” from Continue Watching`),
      error: (e) => {
        this.patch('continue', { items: before });
        this.toast.error(errorMessage(e));
      },
    });
  }

  private patch(key: string, changes: Partial<Row>): void {
    this.rows.update((rows) => rows.map((r) => (r.key === key ? { ...r, ...changes } : r)));
  }
}
