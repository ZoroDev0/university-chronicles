import { Component, DestroyRef, HostListener, OnInit, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { filter, map, startWith } from 'rxjs';
import { ApiProblemError } from '../core/models/api.models';
import { ApiClientService } from '../core/services/api-client.service';
import { BootLoaderService } from '../core/services/boot-loader.service';
import { ConnectionService } from '../core/services/connection.service';
import { WorkspaceStateService } from '../core/services/workspace-state.service';
import { CommandPaletteComponent } from './command-palette.component';
import { NAV_GROUPS } from './nav';

const HEALTH_POLL_MS = 30_000;

@Component({
  selector: 'app-workstation-shell',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet, LucideAngularModule, CommandPaletteComponent],
  template: `
    <a class="skip-link" href="#main">Skip to content</a>
    <div class="shell" [class.collapsed]="state.sidebarCollapsed()">
      <!-- Sidebar (desktop) / drawer (mobile) -->
      @if (state.mobileMenuOpen()) {
        <div class="nav-scrim" (click)="state.mobileMenuOpen.set(false)" aria-hidden="true"></div>
      }
      <aside class="sidebar" [class.open]="state.mobileMenuOpen()" aria-label="Workstation navigation">
        <div class="sb-head">
          <a routerLink="/" class="brand" title="FRAUD / RING — public site">
            <img src="assets/brand-mark.svg" alt="" width="22" height="22" />
            <span class="brand-word">FRAUD <i>/</i> RING</span>
          </a>
          <button type="button" class="btn btn-ghost btn-icon btn-sm only-mobile" aria-label="Close navigation" (click)="state.mobileMenuOpen.set(false)">
            <lucide-icon name="x" [size]="16" />
          </button>
        </div>

        <nav class="sb-nav">
          @for (group of groups; track group.label) {
            <div class="sb-group">
              <div class="sb-group-label">{{ group.label }}</div>
              @for (item of group.items; track item.path) {
                <a
                  class="sb-link"
                  [routerLink]="item.path"
                  routerLinkActive="active"
                  [routerLinkActiveOptions]="{ exact: true }"
                  [attr.title]="state.sidebarCollapsed() ? item.label : null"
                  (click)="state.mobileMenuOpen.set(false)"
                >
                  <lucide-icon [name]="item.icon" [size]="16" [strokeWidth]="1.6" />
                  <span class="sb-text">{{ item.label }}</span>
                </a>
              }
            </div>
          }
        </nav>

        <div class="sb-foot">
          <a routerLink="/app/system" class="health" [class]="'health h-' + conn.state()" [attr.title]="healthTitle()">
            <span class="h-dot" aria-hidden="true"></span>
            <span class="sb-text mono">{{ conn.label() }}</span>
            @if (conn.environmentTarget(); as env) {
              <span class="sb-text mono h-env">{{ env }}</span>
            }
          </a>
          <button
            type="button"
            class="btn btn-ghost btn-icon btn-sm only-desktop collapse-btn"
            [attr.aria-label]="state.sidebarCollapsed() ? 'Expand sidebar' : 'Collapse sidebar'"
            [attr.aria-expanded]="!state.sidebarCollapsed()"
            (click)="state.sidebarCollapsed.set(!state.sidebarCollapsed())"
          >
            <lucide-icon [name]="state.sidebarCollapsed() ? 'panel-left-open' : 'panel-left-close'" [size]="16" />
          </button>
        </div>
      </aside>

      <div class="main-col">
        <header class="topbar">
          <button type="button" class="btn btn-ghost btn-icon btn-sm only-mobile" aria-label="Open navigation" (click)="state.mobileMenuOpen.set(true)">
            <lucide-icon name="menu" [size]="18" />
          </button>

          <nav class="crumbs" aria-label="Breadcrumb">
            <ol>
              @for (c of crumbs(); track $index; let last = $last) {
                <li [attr.aria-current]="last ? 'page' : null">{{ c }}</li>
              }
            </ol>
          </nav>

          <div class="spacer"></div>

          <div class="ds-switch" [class.ds-empty]="!state.activeDataset()">
            <label class="sr-only" for="ds-switch">Active dataset</label>
            <lucide-icon name="database" [size]="14" class="ds-ico" />
            <select id="ds-switch" class="ds-select" (change)="onDatasetChange($event)" [disabled]="state.datasetsStatus() === 'loading' && !state.datasets().length">
              @if (state.datasetsStatus() === 'loading' && !state.datasets().length) {
                <option value="" selected>Loading datasets…</option>
              } @else if (state.datasetsStatus() === 'error') {
                <option value="" selected>Datasets unavailable</option>
              } @else if (!state.datasets().length) {
                <option value="" selected>No datasets yet</option>
              } @else {
                @if (!state.activeDataset()) {
                  <option value="" selected disabled>Select dataset…</option>
                }
                @for (ds of state.datasets(); track ds.id) {
                  <option [value]="ds.id" [selected]="ds.id === state.activeDatasetId()" [disabled]="ds.status !== 'READY'">
                    {{ ds.name }} · {{ ds.nodeCount.toLocaleString() }} V{{ ds.status !== 'READY' ? ' · ' + ds.status : '' }}
                  </option>
                }
              }
            </select>
          </div>

          <button type="button" class="search-btn" (click)="paletteOpen.set(true)" aria-label="Search views and datasets (Ctrl K)">
            <lucide-icon name="search" [size]="14" />
            <span class="only-wide">Search</span>
            <span class="kbd only-wide">Ctrl K</span>
          </button>

          <button
            type="button"
            class="btn btn-ghost btn-icon btn-sm"
            [attr.aria-label]="state.theme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'"
            [title]="state.theme() === 'dark' ? 'Light theme' : 'Dark theme'"
            (click)="state.toggleTheme()"
          >
            <lucide-icon [name]="state.theme() === 'dark' ? 'sun' : 'moon'" [size]="15" />
          </button>
        </header>

        @if (conn.state() === 'offline') {
          <div class="offline-bar" role="alert">
            <lucide-icon name="alert-triangle" [size]="14" />
            <span>The API is unreachable. Views show the last successful data or an error; nothing is simulated.</span>
            <button type="button" class="btn btn-sm" (click)="checkHealth()">Retry connection</button>
          </div>
        }

        <main id="main" class="canvas" tabindex="-1">
          <router-outlet (activate)="onActivate()" />
        </main>
      </div>
    </div>

    @if (paletteOpen()) {
      <app-command-palette (closed)="paletteOpen.set(false)" />
    }
  `,
  styles: `
    :host { display: block; }
    .skip-link { position: absolute; left: -999px; top: 8px; z-index: 300; padding: 8px 12px; background: var(--accent); color: var(--accent-ink); border-radius: var(--r-2); }
    .skip-link:focus { left: 8px; }

    .shell { display: grid; grid-template-columns: var(--sidebar-w) minmax(0, 1fr); min-height: 100vh; transition: grid-template-columns var(--dur-2) var(--ease-out); }
    .shell.collapsed { grid-template-columns: var(--sidebar-w-collapsed) minmax(0, 1fr); }

    .sidebar {
      position: sticky; top: 0; height: 100vh;
      display: flex; flex-direction: column;
      background: var(--bg-sunken);
      border-right: 1px solid var(--line);
      min-width: 0; overflow: hidden; z-index: 60;
    }
    .sb-head { height: var(--topbar-h); display: flex; align-items: center; justify-content: space-between; padding: 0 14px 0 18px; border-bottom: 1px solid var(--line); flex-shrink: 0; }
    .brand { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .brand img { flex-shrink: 0; }
    .brand-word { font-weight: 600; font-size: 12px; letter-spacing: 0.2em; white-space: nowrap; }
    .brand-word i { font-style: normal; color: var(--accent); }

    .sb-nav { flex: 1; overflow-y: auto; overflow-x: hidden; padding: 10px 10px 16px; scrollbar-width: thin; }
    .sb-group + .sb-group { margin-top: 14px; }
    .sb-group-label { padding: 6px 10px 6px; font-family: var(--font-mono); font-size: 9.5px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--ink-3); white-space: nowrap; }
    .sb-link {
      position: relative; display: flex; align-items: center; gap: 11px;
      height: 34px; padding: 0 10px; border-radius: var(--r-2);
      color: var(--ink-2); font-size: var(--fs-sm); white-space: nowrap;
      transition: background var(--dur-1), color var(--dur-1);
    }
    .sb-link:hover { background: var(--surface-hover); color: var(--ink); }
    .sb-link.active { color: var(--ink); background: var(--surface-2); }
    .sb-link.active::before { content: ''; position: absolute; left: -10px; top: 8px; bottom: 8px; width: 2px; background: var(--accent); border-radius: 0 2px 2px 0; }
    .sb-link.active lucide-icon { color: var(--accent); }

    .sb-foot { border-top: 1px solid var(--line); padding: 10px; display: flex; align-items: center; gap: 6px; }
    .health { flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; height: 30px; padding: 0 10px; border-radius: var(--r-2); font-size: var(--fs-2xs); color: var(--ink-2); letter-spacing: 0.04em; text-transform: uppercase; }
    .health:hover { background: var(--surface-hover); }
    .h-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--ink-3); flex-shrink: 0; }
    .h-online .h-dot { background: var(--ok); box-shadow: 0 0 0 3px var(--ok-wash); }
    .h-offline .h-dot { background: var(--bad); box-shadow: 0 0 0 3px var(--bad-wash); }
    .h-unknown .h-dot { animation: pulse 1.2s infinite; }
    .h-env { margin-left: auto; color: var(--ink-3); }

    .collapsed {
      .sb-text, .sb-group-label, .brand-word { display: none; }
      .sb-head { padding: 0; justify-content: center; }
      .sb-link { justify-content: center; padding: 0; }
      .sb-group + .sb-group { margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--line-faint); }
      .sb-foot { flex-direction: column; }
      .health { justify-content: center; padding: 0; flex: none; width: 34px; }
    }

    .main-col { min-width: 0; display: flex; flex-direction: column; }
    .topbar {
      position: sticky; top: 0; z-index: 50;
      height: var(--topbar-h); display: flex; align-items: center; gap: 10px;
      padding: 0 20px; border-bottom: 1px solid var(--line);
      background: color-mix(in srgb, var(--bg) 88%, transparent);
      backdrop-filter: saturate(140%) blur(10px);
    }
    .crumbs ol { display: flex; gap: 8px; list-style: none; margin: 0; padding: 0; font-size: var(--fs-sm); white-space: nowrap; min-width: 0; }
    .crumbs li { color: var(--ink-3); }
    .crumbs li + li::before { content: '/'; margin-right: 8px; color: var(--line-strong); }
    .crumbs li[aria-current='page'] { color: var(--ink); font-weight: 500; }

    .ds-switch { position: relative; display: flex; align-items: center; height: 32px; border: 1px solid var(--line-strong); border-radius: var(--r-2); background: var(--surface-1); max-width: 320px; min-width: 0; }
    .ds-switch:focus-within { border-color: var(--accent); }
    .ds-ico { position: absolute; left: 10px; color: var(--accent); pointer-events: none; }
    .ds-empty .ds-ico { color: var(--ink-3); }
    .ds-select { appearance: none; height: 100%; width: 100%; min-width: 0; padding: 0 28px 0 30px; border: 0; background: transparent url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238a8f94' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 9px center; color: var(--ink); font: inherit; font-size: var(--fs-xs); text-overflow: ellipsis; cursor: pointer; outline: none; }
    .ds-select option { background: var(--surface-1); color: var(--ink); }

    .search-btn { display: inline-flex; align-items: center; gap: 8px; height: 32px; padding: 0 10px; border: 1px solid var(--line-strong); border-radius: var(--r-2); background: var(--surface-1); color: var(--ink-3); font-size: var(--fs-xs); cursor: pointer; }
    .search-btn:hover { color: var(--ink); border-color: var(--ink-3); }

    .offline-bar { display: flex; align-items: center; gap: 10px; padding: 8px 20px; background: var(--bad-wash); border-bottom: 1px solid color-mix(in srgb, var(--bad) 40%, transparent); color: var(--ink); font-size: var(--fs-sm); flex-wrap: wrap; }
    .offline-bar lucide-icon { color: var(--bad); }

    .canvas { flex: 1; padding: 24px 28px 48px; min-width: 0; outline: none; }

    .only-mobile { display: none; }
    .nav-scrim { display: none; }

    @media (max-width: 1180px) { .only-wide { display: none; } }
    @media (max-width: 900px) {
      .shell, .shell.collapsed { grid-template-columns: minmax(0, 1fr); }
      .sidebar { position: fixed; inset: 0 auto 0 0; width: min(300px, 86vw); transform: translateX(-102%); transition: transform var(--dur-3) var(--ease-out); box-shadow: var(--shadow-overlay); }
      .sidebar.open { transform: none; }
      .collapsed .sidebar { .sb-text, .sb-group-label, .brand-word { display: revert; } .sb-link { justify-content: flex-start; padding: 0 10px; } }
      .nav-scrim { display: block; position: fixed; inset: 0; z-index: 55; background: var(--scrim); animation: fade-in var(--dur-2); }
      .only-mobile { display: inline-flex; }
      .only-desktop { display: none; }
      .crumbs li:not([aria-current]) { display: none; }
      .crumbs li + li::before { content: none; }
      .canvas { padding: 18px 16px 40px; }
      .topbar { padding: 0 12px; gap: 8px; }
      .ds-switch { max-width: 46vw; }
    }
    @media (max-width: 520px) {
      .crumbs { display: none; }
    }
  `,
})
export class WorkstationShellComponent implements OnInit {
  private readonly api = inject(ApiClientService);
  private readonly router = inject(Router);
  private readonly boot = inject(BootLoaderService);
  private readonly destroyRef = inject(DestroyRef);
  readonly state = inject(WorkspaceStateService);
  readonly conn = inject(ConnectionService);

  readonly groups = NAV_GROUPS;
  readonly paletteOpen = signal(false);

  readonly crumbs = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      startWith(null),
      map(() => {
        // Walk the router *snapshot* tree: it is always populated, whereas
        // ActivatedRoute.snapshot can be undefined before the first navigation settles.
        let r: ActivatedRouteSnapshot | null = this.router.routerState.snapshot.root;
        while (r?.firstChild) r = r.firstChild;
        const crumb = r?.data?.['crumb'] as string[] | undefined;
        return ['Workstation', ...(crumb ?? [])];
      })
    ),
    { initialValue: ['Workstation'] }
  );

  readonly healthTitle = computed(() => {
    const comps = this.conn.healthComponents();
    const parts = Object.entries(comps).map(([k, v]) => `${k}: ${v}`);
    return parts.length ? `Actuator health — ${parts.join(', ')}` : 'Open system status';
  });

  constructor() {
    // Hand the boot screen over once the dataset context settles (success *or* failure).
    effect(() => {
      const s = this.state.datasetsStatus();
      if (s === 'ready' || s === 'error') this.boot.dismiss();
    });
  }

  ngOnInit(): void {
    this.boot.stage('Establishing connection');
    this.checkHealth(() => {
      this.boot.stage('Preparing investigation environment');
      this.state.refreshDatasets();
    });
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') this.checkHealth();
    }, HEALTH_POLL_MS);
    this.destroyRef.onDestroy(() => clearInterval(timer));
  }

  checkHealth(then?: () => void): void {
    this.api
      .getHealth()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (h) => {
          this.conn.recordHealth(h);
          if (!this.conn.environmentTarget()) this.loadEnvironmentTag();
          then?.();
        },
        error: (err: ApiProblemError) => {
          // 503 with a body = API answered but reports DOWN (e.g. database unavailable).
          if (err.raw && typeof err.raw['status'] === 'string') {
            this.conn.recordHealth(err.raw as { status: string });
          }
          then?.();
        },
      });
  }

  private loadEnvironmentTag(): void {
    this.api
      .getSystemEnvironment()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (env) => this.conn.environmentTarget.set(env.environmentTarget),
        error: () => this.conn.environmentTarget.set(null), // tag is optional; health state already reflects reachability
      });
  }

  onDatasetChange(evt: Event): void {
    const val = (evt.target as HTMLSelectElement).value;
    this.state.setActiveDatasetId(val || null);
  }

  onActivate(): void {
    // Route transition: transform/opacity only, skipped under reduced motion.
    if (this.state.reducedMotion()) return;
    const main = document.getElementById('main');
    main?.classList.remove('route-enter');
    void main?.offsetWidth;
    main?.classList.add('route-enter');
  }

  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent): void {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      this.paletteOpen.set(!this.paletteOpen());
    } else if (e.key === 'Escape' && this.state.mobileMenuOpen()) {
      this.state.mobileMenuOpen.set(false);
    }
  }
}
