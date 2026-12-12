import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Subject, debounceTime } from 'rxjs';
import { AdminMovie, Page } from '../core/models';
import { AdminService } from '../core/services/catalog.services';
import { ConfirmService, ToastService, errorMessage } from '../core/services/ui.services';
import { IconComponent } from '../shared/icon.component';
import { PaginationComponent } from '../shared/pagination.component';
import { RuntimePipe } from '../shared/pipes';
import { EmptyStateComponent, ErrorStateComponent, LoadingSpinnerComponent } from '../shared/states.component';

@Component({
  selector: 'app-movies-admin-page',
  imports: [RouterLink, IconComponent, PaginationComponent, RuntimePipe, LoadingSpinnerComponent, ErrorStateComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header">
      <div><span class="eyebrow">Content</span><h1>Movies</h1>@if (page(); as p) { <p>{{ p.totalElements }} titles in the catalogue</p> }</div>
      <div class="tools">
        <input class="input" type="search" placeholder="Filter by title…" (input)="search$.next($any($event.target).value)" aria-label="Filter movies" />
        <a class="btn btn-primary" routerLink="/admin/movies/new"><app-icon name="plus" /> Add movie</a>
      </div>
    </div>

    @if (loading() && !page()) {
      <app-loading-spinner />
    } @else if (error()) {
      <app-error-state [message]="error()!" (retry)="load()" />
    } @else if (page(); as p) {
      @if (p.content.length === 0) {
        <app-empty-state icon="film" title="No movies found" message="Try a different filter or add a new title." />
      } @else {
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Movie</th><th>Year</th><th>Runtime</th><th>Rating</th><th>Genres</th><th>Plays</th><th>Featured</th><th></th></tr></thead>
            <tbody>
              @for (m of p.content; track m.id) {
                <tr>
                  <td><div class="title">
                    @if (m.posterUrl) { <img [src]="m.posterUrl" alt="" /> } @else { <span class="ph"></span> }
                    <div><strong>{{ m.title }}</strong><small class="muted">{{ m.contentRating }} · {{ m.language }}</small></div>
                  </div></td>
                  <td>{{ m.releaseYear }}</td>
                  <td>{{ m.durationMinutes | runtime }}</td>
                  <td>★ {{ m.rating }}</td>
                  <td class="muted small">{{ genreNames(m) }}</td>
                  <td>{{ m.viewCount }}</td>
                  <td>
                    <button type="button" class="star" [class.on]="m.featured" (click)="toggleFeatured(m)"
                            [attr.aria-label]="m.featured ? 'Unfeature' : 'Feature'" [title]="m.featured ? 'Featured on the home hero' : 'Feature on the home hero'">
                      <app-icon name="star" [filled]="m.featured" [size]="20" />
                    </button>
                  </td>
                  <td class="actions">
                    <a class="btn btn-ghost btn-sm" [routerLink]="['/admin/movies', m.id]"><app-icon name="edit" /> Edit</a>
                    <button type="button" class="btn btn-danger btn-sm" (click)="remove(m)" aria-label="Delete"><app-icon name="trash" /></button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-pagination [page]="p.page" [totalPages]="p.totalPages" (pageChange)="goTo($event)" />
      }
    }
  `,
  styles: `
    .tools { display: flex; gap: 10px; flex-wrap: wrap; } .tools .input { width: 240px; height: 44px; }
    .title { display: flex; align-items: center; gap: 12px; min-width: 220px; }
    .title img, .ph { width: 38px; aspect-ratio: 2/3; object-fit: cover; border-radius: 5px; background: var(--surface-3); flex: none; }
    .title div { display: flex; flex-direction: column; } .title small { font-size: .75rem; }
    .small { font-size: .8rem; max-width: 200px; }
    .star { background: none; border: 0; cursor: pointer; color: var(--text-dim); padding: 4px; } .star.on { color: var(--gold); }
    .actions { white-space: nowrap; text-align: right; } .actions > * { margin-left: 6px; }
  `,
})
export class MoviesAdminPage {
  private readonly admin = inject(AdminService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly page = signal<Page<AdminMovie> | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly search$ = new Subject<string>();
  private query = '';
  private pageIndex = 0;

  constructor() {
    this.search$.pipe(debounceTime(300), takeUntilDestroyed(inject(DestroyRef))).subscribe((q) => {
      this.query = q.trim();
      this.pageIndex = 0;
      this.load();
    });
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.admin.movies(this.query, this.pageIndex, 20).subscribe({
      next: (p) => {
        this.page.set(p);
        this.loading.set(false);
      },
      error: (e) => {
        this.loading.set(false);
        this.error.set(errorMessage(e, 'Could not load movies.'));
      },
    });
  }

  protected goTo(p: number): void {
    this.pageIndex = p;
    this.load();
  }

  protected genreNames(m: AdminMovie): string {
    return m.genres.map((g) => g.name).join(', ');
  }

  protected toggleFeatured(m: AdminMovie): void {
    this.admin.setFeatured(m.id, !m.featured).subscribe({
      next: (updated) => {
        this.page.update((p) => (p ? { ...p, content: p.content.map((x) => (x.id === m.id ? updated : x)) } : p));
        this.toast.success(updated.featured ? `“${m.title}” is now featured` : `“${m.title}” removed from featured`);
      },
      error: (e) => this.toast.error(errorMessage(e)),
    });
  }

  protected async remove(m: AdminMovie): Promise<void> {
    const ok = await this.confirm.ask({
      title: `Delete “${m.title}”?`,
      message: 'This permanently removes the movie, its video assets, and every user’s list entries, history and ratings for it.',
      confirmLabel: 'Delete movie',
      danger: true,
    });
    if (!ok) return;
    this.admin.deleteMovie(m.id).subscribe({
      next: () => {
        this.toast.success(`Deleted “${m.title}”`);
        this.load();
      },
      error: (e) => this.toast.error(errorMessage(e)),
    });
  }
}
