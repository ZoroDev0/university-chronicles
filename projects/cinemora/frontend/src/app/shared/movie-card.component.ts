import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MovieSummary } from '../core/models';
import { WatchlistService } from '../core/services/watchlist.service';
import { ToastService, errorMessage } from '../core/services/ui.services';
import { IconComponent } from './icon.component';
import { RuntimePipe } from './pipes';

@Component({
  selector: 'app-movie-card',
  imports: [RouterLink, IconComponent, RuntimePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './movie-card.component.html',
  styleUrl: './movie-card.component.scss',
})
export class MovieCardComponent {
  private readonly router = inject(Router);
  private readonly watchlist = inject(WatchlistService);
  private readonly toast = inject(ToastService);

  readonly movie = input.required<MovieSummary>();
  /** 0-100 when shown in Continue Watching. */
  readonly progress = input<number | null>(null);
  readonly rank = input<number | null>(null);
  readonly removable = input(false);
  readonly removed = output<MovieSummary>();

  protected readonly imageFailed = signal(false);
  protected readonly saved = computed(() => this.watchlist.has(this.movie().id));
  protected readonly year = computed(() => this.movie().releaseYear);

  protected play(event: Event): void {
    event.stopPropagation();
    event.preventDefault();
    void this.router.navigate(['/watch', this.movie().id]);
  }

  protected toggleList(event: Event): void {
    event.stopPropagation();
    event.preventDefault();
    const wasSaved = this.saved();
    this.watchlist.toggle(this.movie().id).subscribe({
      next: () => this.toast.success(wasSaved ? 'Removed from My List' : `Added “${this.movie().title}” to My List`),
      error: (e) => this.toast.error(errorMessage(e)),
    });
  }

  protected remove(event: Event): void {
    event.stopPropagation();
    event.preventDefault();
    this.removed.emit(this.movie());
  }
}
