import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { Genre, MovieSummary, Page } from '../core/models';
import { MovieService } from '../core/services/movie.service';
import { errorMessage } from '../core/services/ui.services';
import { MovieCardComponent } from '../shared/movie-card.component';
import { PaginationComponent } from '../shared/pagination.component';
import { EmptyStateComponent, ErrorStateComponent } from '../shared/states.component';

const SORTS = [
  { value: 'popularity,desc', label: 'Most popular' },
  { value: 'rating,desc', label: 'Top rated' },
  { value: 'year,desc', label: 'Newest releases' },
  { value: 'created,desc', label: 'Recently added' },
  { value: 'title,asc', label: 'Title A–Z' },
  { value: 'duration,asc', label: 'Shortest first' },
];

const DURATIONS = [
  { value: '', label: 'Any length' },
  { value: '100', label: 'Under 100 min' },
  { value: '120', label: 'Under 2 hours' },
  { value: '150', label: 'Under 2½ hours' },
];

@Component({
  selector: 'app-movies-page',
  imports: [MovieCardComponent, PaginationComponent, EmptyStateComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <div class="page-header">
        <div>
          <span class="eyebrow">Browse</span>
          <h1>{{ activeGenre()?.name ?? 'All Movies' }}</h1>
          @if (result(); as r) { <p>{{ r.totalElements }} {{ r.totalElements === 1 ? 'title' : 'titles' }}</p> }
        </div>
        <div class="filters">
          <select class="input" [value]="maxDuration() ?? ''" (change)="update({ maxDuration: $any($event.target).value || null })" aria-label="Runtime">
            @for (d of durations; track d.value) { <option [value]="d.value">{{ d.label }}</option> }
          </select>
          <select class="input" [value]="sort() ?? sorts[0].value" (change)="update({ sort: $any($event.target).value })" aria-label="Sort by">
            @for (s of sorts; track s.value) { <option [value]="s.value">{{ s.label }}</option> }
          </select>
        </div>
      </div>

      <div class="chips" role="tablist" aria-label="Genres">
        <button type="button" class="chip" [class.active]="!genre()" (click)="update({ genre: null })">All</button>
        @for (g of genres(); track g.id) {
          <button type="button" class="chip" [class.active]="genre() === g.slug" (click)="update({ genre: g.slug })">{{ g.name }}</button>
        }
      </div>

      @if (error()) {
        <app-error-state [message]="error()!" (retry)="load()" />
      } @else if (loading() && !result()) {
        <div class="grid-posters">
          @for (i of skeletons; track i) { <div class="skeleton ph"></div> }
        </div>
      } @else if (result(); as r) {
        @if (r.content.length === 0) {
          <app-empty-state icon="search" title="No movies match these filters" message="Try another genre or a longer runtime." />
        } @else {
          <div class="grid-posters" [class.dim]="loading()">
            @for (m of r.content; track m.id) { <app-movie-card [movie]="m" /> }
          </div>
          <app-pagination [page]="r.page" [totalPages]="r.totalPages" (pageChange)="update({ page: $event })" />
        }
      }
    </div>
  `,
  styles: `
    .filters { display: flex; gap: 10px; flex-wrap: wrap; }
    .filters .input { width: auto; min-width: 170px; height: 42px; }
    .chips { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 8px; margin-bottom: 28px; scrollbar-width: none; }
    .chips::-webkit-scrollbar { display: none; }
    .ph { aspect-ratio: 2/3; border-radius: var(--radius); }
    .dim { opacity: .55; transition: opacity .2s; }
  `,
})
export class MoviesPage {
  private readonly movies = inject(MovieService);
  private readonly router = inject(Router);

  // Query parameters (bound by the router).
  readonly genre = input<string | undefined>();
  readonly sort = input<string | undefined>();
  readonly page = input<string | undefined>();
  readonly maxDuration = input<string | undefined>();

  protected readonly sorts = SORTS;
  protected readonly durations = DURATIONS;
  protected readonly skeletons = Array.from({ length: 18 }, (_, i) => i);
  protected readonly genres = signal<Genre[]>([]);
  protected readonly result = signal<Page<MovieSummary> | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly activeGenre = computed(() => this.genres().find((g) => g.slug === this.genre()) ?? null);

  constructor() {
    this.movies.genres().subscribe({ next: (g) => this.genres.set(g) });
    effect(() => {
      // Re-query whenever any query parameter changes.
      this.genre(); this.sort(); this.page(); this.maxDuration();
      untracked(() => this.load());
    });
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.movies
      .list({
        genre: this.genre(),
        sort: this.sort() ?? SORTS[0].value,
        page: Number(this.page() ?? 0),
        size: 24,
        maxDuration: this.maxDuration() ? Number(this.maxDuration()) : undefined,
      })
      .subscribe({
        next: (r) => {
          this.result.set(r);
          this.loading.set(false);
        },
        error: (e) => {
          this.loading.set(false);
          this.error.set(errorMessage(e, 'Could not load movies.'));
        },
      });
  }

  protected update(changes: Record<string, string | number | null>): void {
    const resetPage = !('page' in changes);
    void this.router.navigate([], {
      queryParams: { ...changes, ...(resetPage ? { page: null } : {}) },
      queryParamsHandling: 'merge',
    });
  }
}
