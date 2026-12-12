import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MovieService } from '../core/services/movie.service';

/** Shared cinematic layout for sign-in / sign-up: an animated wall of catalogue posters behind a glass card. */
@Component({
  selector: 'app-auth-shell',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="shell">
      <div class="wall" aria-hidden="true">
        @for (col of columns(); track $index) {
          <div class="col" [style.animation-duration.s]="40 + $index * 6" [class.reverse]="$index % 2 === 1">
            @for (src of col; track $index) { <img [src]="src" alt="" loading="lazy" /> }
            @for (src of col; track $index) { <img [src]="src" alt="" loading="lazy" /> }
          </div>
        }
      </div>
      <div class="veil"></div>
      <header><a routerLink="/" class="logo">CINEMORA</a></header>
      <div class="content">
        <section class="pitch">
          <h1>Stories that<br /><span>stay with you.</span></h1>
          <p>Stream a hand-picked catalogue, pick up exactly where you left off, and let our AI movie assistant find your next favourite.</p>
        </section>
        <section class="card"><ng-content /></section>
      </div>
    </div>
  `,
  styleUrl: './auth-shell.component.scss',
})
export class AuthShellComponent {
  protected readonly columns = signal<string[][]>([]);

  constructor() {
    inject(MovieService)
      .list({ size: 36, sort: 'popularity,desc' })
      .subscribe({
        next: (page) => {
          const posters = page.content.map((m) => m.posterUrl).filter((u): u is string => !!u);
          const cols: string[][] = [[], [], [], [], [], []];
          posters.forEach((p, i) => cols[i % cols.length].push(p));
          this.columns.set(cols.filter((c) => c.length));
        },
        error: () => this.columns.set([]),
      });
  }
}
