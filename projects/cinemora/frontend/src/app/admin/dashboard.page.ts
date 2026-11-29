import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Dashboard } from '../core/models';
import { AdminService } from '../core/services/catalog.services';
import { ToastService, errorMessage } from '../core/services/ui.services';
import { IconComponent } from '../shared/icon.component';
import { TimeAgoPipe } from '../shared/pipes';
import { ErrorStateComponent, LoadingSpinnerComponent } from '../shared/states.component';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink, IconComponent, TimeAgoPipe, LoadingSpinnerComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header">
      <div><span class="eyebrow">Overview</span><h1>Dashboard</h1><p>Platform health at a glance.</p></div>
      <a class="btn btn-primary" routerLink="/admin/movies/new"><app-icon name="plus" /> Add movie</a>
    </div>

    @if (loading()) {
      <app-loading-spinner />
    } @else if (error()) {
      <app-error-state [message]="error()!" (retry)="load()" />
    } @else if (data(); as d) {
      <div class="stats">
        @for (s of stats(); track s.label) {
          <div class="stat panel">
            <span class="icon"><app-icon [name]="s.icon" [size]="20" /></span>
            <span class="value">{{ s.value }}</span>
            <span class="label">{{ s.label }}</span>
          </div>
        }
      </div>

      <div class="grid2">
        <section class="panel">
          <h2>Popular movies</h2>
          <p class="muted sub">Ranked by recorded playback sessions, then catalogue popularity.</p>
          <table class="table">
            <thead><tr><th>#</th><th>Title</th><th>Plays</th><th>In lists</th></tr></thead>
            <tbody>
              @for (p of d.popularMovies; track p.movie.id; let i = $index) {
                <tr>
                  <td class="muted">{{ i + 1 }}</td>
                  <td><a class="title" [routerLink]="['/admin/movies', p.movie.id]">
                    @if (p.movie.posterUrl) { <img [src]="p.movie.posterUrl" alt="" /> }
                    {{ p.movie.title }}</a></td>
                  <td>{{ p.views }}</td>
                  <td>{{ p.watchlistCount }}</td>
                </tr>
              }
            </tbody>
          </table>
        </section>

        <div class="col">
          <section class="panel">
            <h2>AI / RAG index</h2>
            <p class="muted sub">
              Mode: <span class="badge" [class.badge-ai]="d.aiMode === 'LLM'" [class.badge-demo]="d.aiMode !== 'LLM'">{{ d.aiMode === 'LLM' ? 'LLM ENABLED' : 'DEMO FALLBACK' }}</span>
              · {{ d.indexedChunks }} chunks indexed
            </p>
            <button type="button" class="btn btn-ghost btn-sm" (click)="reindex()" [disabled]="reindexing()">
              <app-icon name="refresh" /> {{ reindexing() ? 'Re-indexing…' : 'Rebuild embeddings' }}
            </button>
          </section>

          <section class="panel">
            <h2>Genres</h2>
            <div class="bars">
              @for (g of d.genreDistribution; track g.name) {
                <div class="bar-row">
                  <span class="name">{{ g.name }}</span>
                  <span class="bar"><span [style.width.%]="maxGenre() ? (g.movieCount / maxGenre()) * 100 : 0"></span></span>
                  <span class="n">{{ g.movieCount }}</span>
                </div>
              }
            </div>
          </section>

          <section class="panel">
            <h2>Newest members</h2>
            <ul class="users">
              @for (u of d.recentUsers; track u.id) {
                <li><strong>{{ u.displayName }}</strong>
                  @if (u.role === 'ADMIN') { <span class="badge">ADMIN</span> }
                  <span class="muted">{{ u.createdAt | timeAgo }}</span></li>
              }
            </ul>
          </section>
        </div>
      </div>
    }
  `,
  styles: `
    .stats { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 14px; margin-bottom: 22px; }
    .stat { display: flex; flex-direction: column; gap: 4px; padding: 18px; }
    .stat .icon { width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; background: var(--accent-soft); color: var(--accent); margin-bottom: 8px; }
    .stat .value { font-family: var(--font-display); font-size: 1.9rem; font-weight: 800; }
    .stat .label { color: var(--text-muted); font-size: .82rem; }
    .grid2 { display: grid; grid-template-columns: 1.4fr 1fr; gap: 18px; align-items: start; }
    .col { display: flex; flex-direction: column; gap: 18px; }
    h2 { font-size: 1.1rem; margin: 0; }
    .sub { font-size: .82rem; margin: 4px 0 16px; }
    .title { display: flex; align-items: center; gap: 10px; font-weight: 600; }
    .title img { width: 30px; aspect-ratio: 2/3; object-fit: cover; border-radius: 4px; }
    .bars { display: flex; flex-direction: column; gap: 8px; margin-top: 14px; }
    .bar-row { display: grid; grid-template-columns: 90px 1fr 26px; gap: 10px; align-items: center; font-size: .82rem; }
    .bar { height: 8px; border-radius: 4px; background: var(--surface-3); overflow: hidden; }
    .bar span { display: block; height: 100%; background: linear-gradient(90deg, #b3101f, #ff4655); }
    .n { text-align: right; color: var(--text-muted); }
    .users { list-style: none; padding: 0; margin: 12px 0 0; display: flex; flex-direction: column; gap: 10px; font-size: .88rem; }
    .users li { display: flex; gap: 8px; align-items: center; }
    .users .muted { margin-left: auto; font-size: .78rem; }
    @media (max-width: 1100px) { .grid2 { grid-template-columns: 1fr; } }
  `,
})
export class DashboardPage {
  private readonly admin = inject(AdminService);
  private readonly toast = inject(ToastService);

  protected readonly data = signal<Dashboard | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly reindexing = signal(false);
  protected readonly maxGenre = computed(() => Math.max(0, ...(this.data()?.genreDistribution.map((g) => g.movieCount) ?? [0])));
  protected readonly stats = computed(() => {
    const d = this.data();
    if (!d) return [];
    return [
      { label: 'Total users', value: d.totalUsers, icon: 'users' },
      { label: 'Total movies', value: d.totalMovies, icon: 'film' },
      { label: 'Series', value: d.totalSeries, icon: 'tv' },
      { label: 'Genres', value: d.totalGenres, icon: 'tag' },
      { label: 'Featured', value: d.featuredMovies, icon: 'star' },
      { label: 'Playback sessions', value: d.totalPlaybackSessions, icon: 'play' },
      { label: 'My List saves', value: d.totalWatchlistEntries, icon: 'plus' },
    ];
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.admin.dashboard().subscribe({
      next: (d) => {
        this.data.set(d);
        this.loading.set(false);
      },
      error: (e) => {
        this.loading.set(false);
        this.error.set(errorMessage(e, 'Could not load the dashboard.'));
      },
    });
  }

  protected reindex(): void {
    this.reindexing.set(true);
    this.admin.reindex().subscribe({
      next: (r) => {
        this.reindexing.set(false);
        this.toast.success(`Re-indexed ${r.indexed} movies (${r.chunks} chunks) in ${r.millis} ms`);
        this.load();
      },
      error: (e) => {
        this.reindexing.set(false);
        this.toast.error(errorMessage(e));
      },
    });
  }
}
