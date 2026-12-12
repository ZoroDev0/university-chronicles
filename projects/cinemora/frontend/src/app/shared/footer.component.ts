import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer>
      <div class="cols">
        <div class="brand">
          <span class="logo">CINEMORA</span>
          <p>An intelligent movie discovery and streaming platform. Built as an academic project.</p>
        </div>
        <nav>
          <a routerLink="/movies">Movies</a>
          <a routerLink="/series">Series</a>
          <a routerLink="/my-list">My List</a>
          <a routerLink="/assistant">AI Assistant</a>
        </nav>
      </div>
      <p class="legal">
        Movie metadata images are provided by The Movie Database (TMDB) for non-commercial, educational use;
        CINEMORA is not endorsed or certified by TMDB. Playback uses open-licensed demo media
        (Big Buck Bunny, Sintel, Tears of Steel — © Blender Foundation, CC BY) in place of commercial films.
      </p>
    </footer>
  `,
  styles: `
    footer { padding: 48px var(--gutter) 40px; margin-top: 40px; border-top: 1px solid var(--border); color: var(--text-dim); font-size: .85rem; }
    .cols { display: flex; justify-content: space-between; gap: 32px; flex-wrap: wrap; margin-bottom: 26px; }
    .logo { font-family: var(--font-display); font-weight: 900; letter-spacing: .08em; color: var(--accent); font-size: 1.2rem; }
    .brand p { max-width: 360px; margin: 8px 0 0; }
    nav { display: flex; gap: 22px; flex-wrap: wrap; }
    nav a:hover { color: var(--text); }
    .legal { max-width: 900px; line-height: 1.6; margin: 0; font-size: .78rem; }
  `,
})
export class FooterComponent {}
