import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { MovieSummary } from '../core/models';
import { IconComponent } from './icon.component';
import { MovieCardComponent } from './movie-card.component';

export interface CarouselItem {
  movie: MovieSummary;
  progress?: number;
}

/** Horizontally scrolling row of movie cards with arrow navigation and scroll snapping. */
@Component({
  selector: 'app-movie-carousel',
  imports: [MovieCardComponent, IconComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="row" [attr.aria-label]="title()">
      <header>
        <h2>{{ title() }}</h2>
        @if (subtitle()) { <span class="sub">{{ subtitle() }}</span> }
        @if (seeAllLink()) { <a class="see-all" [routerLink]="seeAllLink()" [queryParams]="seeAllParams()">Explore all <app-icon name="chevron-right" [size]="16" /></a> }
      </header>
      <div class="viewport">
        @if (canLeft()) {
          <button type="button" class="arrow left" (click)="scroll(-1)" aria-label="Scroll left"><app-icon name="chevron-left" [size]="30" /></button>
        }
        <div class="track" #track (scroll)="updateArrows()">
          @if (loading()) {
            @for (i of placeholders; track i) { <div class="slot"><div class="skeleton ph"></div></div> }
          } @else {
            @for (item of items(); track item.movie.id; let i = $index) {
              <div class="slot">
                <app-movie-card [movie]="item.movie" [progress]="item.progress ?? null" [rank]="ranked() ? i + 1 : null"
                                [removable]="removable()" (removed)="removed.emit($event)" />
              </div>
            }
          }
        </div>
        @if (canRight()) {
          <button type="button" class="arrow right" (click)="scroll(1)" aria-label="Scroll right"><app-icon name="chevron-right" [size]="30" /></button>
        }
      </div>
    </section>
  `,
  styleUrl: './movie-carousel.component.scss',
})
export class MovieCarouselComponent {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly items = input<CarouselItem[]>([]);
  readonly loading = input(false);
  readonly ranked = input(false);
  readonly removable = input(false);
  readonly seeAllLink = input<string | null>(null);
  readonly seeAllParams = input<Record<string, string> | null>(null);
  readonly removed = output<MovieSummary>();

  protected readonly placeholders = [0, 1, 2, 3, 4, 5, 6, 7];
  protected readonly canLeft = signal(false);
  protected readonly canRight = signal(true);
  private readonly track = viewChild<ElementRef<HTMLElement>>('track');

  constructor() {
    afterNextRender(() => this.updateArrows());
  }

  protected scroll(direction: 1 | -1): void {
    const el = this.track()?.nativeElement;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth * 0.85, behavior: 'smooth' });
  }

  protected updateArrows(): void {
    const el = this.track()?.nativeElement;
    if (!el) return;
    this.canLeft.set(el.scrollLeft > 8);
    this.canRight.set(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }
}
