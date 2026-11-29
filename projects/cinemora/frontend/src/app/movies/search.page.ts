import { ChangeDetectionStrategy, Component, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MovieSummary, Page } from '../core/models';
import { MovieService } from '../core/services/movie.service';
import { errorMessage } from '../core/services/ui.services';
import { IconComponent } from '../shared/icon.component';
import { MovieCardComponent } from '../shared/movie-card.component';
import { PaginationComponent } from '../shared/pagination.component';
import { EmptyStateComponent, ErrorStateComponent, LoadingSpinnerComponent } from '../shared/states.component';

@Component({
  selector: 'app-search-page',
  imports: [MovieCardComponent, PaginationComponent, EmptyStateComponent, ErrorStateComponent, LoadingSpinnerComponent, RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <div class="page-header">
        <div>
          <span class="eyebrow">Search</span>
          <h1>@if (q()) { Results for “{{ q() }}” } @else { Search CINEMORA }</h1>
          @if (result(); as r) { <p>{{ r.totalElements }} {{ r.totalElements === 1 ? 'match' : 'matches' }} across titles, directors, cast and themes</p> }
        </div>
      </div>

      @if (!q()) {
        <app-empty-state icon="search" title="Find your next story" message="Search by title, director, actor or theme using the search bar above." />
      } @else if (error()) {
        <app-error-state [message]="error()!" (retry)="load()" />
      } @else if (loading() && !result()) {
        <app-loading-spinner label="Searching the catalogue…" />
      } @else if (result(); as r) {
        @if (r.content.length === 0) {
          <app-empty-state icon="search" [title]="'No results for “' + q() + '”'" message="Keyword search looks at titles, people and themes. For a description like “a heartwarming space adventure”, try the AI Assistant.">
            <a class="btn btn-primary" routerLink="/assistant" [queryParams]="{ q: q() }"><app-icon name="sparkles" /> Ask the AI Assistant</a>
          </app-empty-state>
        } @else {
          <div class="grid-posters" [style.opacity]="loading() ? 0.55 : 1">
            @for (m of r.content; track m.id) { <app-movie-card [movie]="m" /> }
          </div>
          <app-pagination [page]="r.page" [totalPages]="r.totalPages" (pageChange)="goTo($event)" />
          <p class="ai-hint muted">Looking for a mood rather than a name?
            <a routerLink="/assistant" [queryParams]="{ q: q() }">Ask the AI Assistant</a>.</p>
        }
      }
    </div>
  `,
  styles: `.ai-hint { text-align: center; margin-top: 32px; } .ai-hint a { color: var(--text); font-weight: 600; text-decoration: underline; }`,
})
export class SearchPage {
  private readonly movies = inject(MovieService);
  private readonly router = inject(Router);

  readonly q = input<string | undefined>();
  readonly page = input<string | undefined>();

  protected readonly result = signal<Page<MovieSummary> | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    effect(() => {
      this.q(); this.page();
      untracked(() => this.load());
    });
  }

  load(): void {
    const q = this.q()?.trim();
    if (!q) {
      this.result.set(null);
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.movies.search(q, Number(this.page() ?? 0), 24).subscribe({
      next: (r) => {
        this.result.set(r);
        this.loading.set(false);
      },
      error: (e) => {
        this.loading.set(false);
        this.error.set(errorMessage(e, 'Search failed.'));
      },
    });
  }

  protected goTo(page: number): void {
    void this.router.navigate([], { queryParams: { page }, queryParamsHandling: 'merge' });
  }
}
