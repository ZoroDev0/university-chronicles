import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MovieSummary } from '../core/models';
import { ToastService, errorMessage } from '../core/services/ui.services';
import { WatchlistService } from '../core/services/watchlist.service';
import { IconComponent } from './icon.component';
import { RuntimePipe } from './pipes';

/** Full-bleed featured banner that rotates through featured titles. */
@Component({
  selector: 'app-hero-banner',
  imports: [IconComponent, RuntimePipe, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './hero-banner.component.html',
  styleUrl: './hero-banner.component.scss',
})
export class HeroBannerComponent {
  private readonly router = inject(Router);
  private readonly watchlist = inject(WatchlistService);
  private readonly toast = inject(ToastService);

  readonly movies = input<MovieSummary[]>([]);
  readonly loading = input(false);

  protected readonly index = signal(0);
  protected readonly current = computed(() => this.movies()[this.index()] ?? null);
  /** Single-item list so the text block is re-created (and re-animated) on every slide change. */
  protected readonly currentList = computed(() => {
    const m = this.current();
    return m ? [m] : [];
  });
  protected readonly saved = computed(() => {
    const m = this.current();
    return m ? this.watchlist.has(m.id) : false;
  });
  protected readonly failedImages = signal<ReadonlySet<string>>(new Set());

  private timer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    effect(() => {
      if (this.movies().length > 1) this.startTimer();
    });
    inject(DestroyRef).onDestroy(() => this.stopTimer());
  }

  protected backdrop(m: MovieSummary): string | null {
    const candidates = [m.backdropUrl, m.posterUrl].filter((u): u is string => !!u && !this.failedImages().has(u));
    return candidates[0] ?? null;
  }

  protected isPosterOnly(m: MovieSummary): boolean {
    return this.backdrop(m) === m.posterUrl;
  }

  protected markFailed(url: string | null): void {
    if (!url) return;
    this.failedImages.update((s) => new Set([...s, url]));
  }

  protected go(i: number): void {
    this.index.set(i);
    this.startTimer();
  }

  protected play(): void {
    const m = this.current();
    if (m) void this.router.navigate(['/watch', m.id]);
  }

  protected toggleList(): void {
    const m = this.current();
    if (!m) return;
    const wasSaved = this.saved();
    this.watchlist.toggle(m.id).subscribe({
      next: () => this.toast.success(wasSaved ? 'Removed from My List' : `Added “${m.title}” to My List`),
      error: (e) => this.toast.error(errorMessage(e)),
    });
  }

  private startTimer(): void {
    this.stopTimer();
    this.timer = setInterval(() => {
      const n = this.movies().length;
      if (n > 1) this.index.update((i) => (i + 1) % n);
    }, 9000);
  }

  private stopTimer(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }
}
