import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WatchlistEntry } from '../core/models';
import { ToastService, errorMessage } from '../core/services/ui.services';
import { WatchlistService } from '../core/services/watchlist.service';
import { IconComponent } from '../shared/icon.component';
import { MovieCardComponent } from '../shared/movie-card.component';
import { EmptyStateComponent, ErrorStateComponent, LoadingSpinnerComponent } from '../shared/states.component';

@Component({
  selector: 'app-my-list-page',
  imports: [MovieCardComponent, EmptyStateComponent, ErrorStateComponent, LoadingSpinnerComponent, RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <div class="page-header">
        <div>
          <span class="eyebrow">Your collection</span>
          <h1>My List</h1>
          @if (!loading() && !error()) { <p>{{ visible().length }} {{ visible().length === 1 ? 'title' : 'titles' }} saved</p> }
        </div>
      </div>

      @if (loading()) {
        <app-loading-spinner />
      } @else if (error()) {
        <app-error-state [message]="error()!" (retry)="load()" />
      } @else if (visible().length === 0) {
        <app-empty-state icon="plus" title="Your list is empty" message="Tap + on any title to save it here for later.">
          <a class="btn btn-primary" routerLink="/movies"><app-icon name="grid" /> Browse movies</a>
        </app-empty-state>
      } @else {
        <div class="grid-posters">
          @for (e of visible(); track e.movie.id) {
            <app-movie-card [movie]="e.movie" />
          }
        </div>
      }
    </div>
  `,
})
export class MyListPage {
  private readonly watchlist = inject(WatchlistService);
  private readonly toast = inject(ToastService);

  protected readonly entries = signal<WatchlistEntry[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  /** Hides titles removed from the list on this page (via a card's ✓ button) without reloading. */
  protected readonly visible = computed(() => this.entries().filter((e) => this.watchlist.has(e.movie.id)));

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.watchlist.list().subscribe({
      next: (list) => {
        this.entries.set(list);
        this.loading.set(false);
      },
      error: (e) => {
        this.loading.set(false);
        this.error.set(errorMessage(e, 'Could not load your list.'));
        this.toast.error('Could not load your list');
      },
    });
  }
}
