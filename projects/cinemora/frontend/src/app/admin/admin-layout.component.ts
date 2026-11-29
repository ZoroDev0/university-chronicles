import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { IconComponent } from '../shared/icon.component';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="admin">
      <aside>
        <div class="label"><app-icon name="shield" [size]="16" /> Admin console</div>
        <nav>
          <a routerLink="/admin" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }"><app-icon name="dashboard" [size]="18" /> Dashboard</a>
          <a routerLink="/admin/movies" routerLinkActive="active"><app-icon name="film" [size]="18" /> Movies</a>
          <a routerLink="/admin/genres" routerLinkActive="active"><app-icon name="tag" [size]="18" /> Genres</a>
          <a routerLink="/admin/users" routerLinkActive="active"><app-icon name="users" [size]="18" /> Users</a>
        </nav>
        <p class="note">Every action here is authorised server-side (ROLE_ADMIN).</p>
      </aside>
      <section class="body"><router-outlet /></section>
    </div>
  `,
  styles: `
    .admin { display: grid; grid-template-columns: 240px 1fr; min-height: 100vh; padding-top: var(--nav-h); }
    aside { border-right: 1px solid var(--border); background: var(--bg-elevated); padding: 24px 14px; position: sticky; top: var(--nav-h); height: calc(100vh - var(--nav-h)); }
    .label { display: flex; align-items: center; gap: 8px; color: var(--gold); font-size: .75rem; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; padding: 0 10px 16px; }
    nav { display: flex; flex-direction: column; gap: 2px; }
    nav a { display: flex; align-items: center; gap: 12px; padding: 11px 12px; border-radius: var(--radius-sm); color: var(--text-muted); font-weight: 500; transition: background .15s, color .15s; }
    nav a:hover { background: rgba(255,255,255,.04); color: var(--text); }
    nav a.active { background: var(--accent-soft); color: #fff; }
    .note { font-size: .75rem; color: var(--text-dim); padding: 20px 10px 0; }
    .body { padding: 32px var(--gutter) 60px; min-width: 0; }
    @media (max-width: 860px) {
      .admin { grid-template-columns: 1fr; }
      aside { position: static; height: auto; padding: 12px; }
      nav { flex-direction: row; overflow-x: auto; }
      .note, .label { display: none; }
    }
  `,
})
export class AdminLayoutComponent {}
