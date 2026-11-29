import { Component, DestroyRef, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter, map } from 'rxjs';
import { ApiService } from './core/api.service';
import { SystemStatus } from './core/models';

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
interface NavItem { path: string; label: string; short: string; icon: string; hint: string }
interface NavGroup { title: string; items: NavItem[] }

const ICONS = {
  dashboard: 'M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 8h6V4h-6z',
  predict: 'M12 3c3.5 4.3 6 7.5 6 10.5a6 6 0 01-12 0C6 10.5 8.5 7.3 12 3z',
  compare: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  explain: 'M12 3a6 6 0 00-3 11.2V17h6v-2.8A6 6 0 0012 3zM9 21h6',
  dataset: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zm0 0v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
  experiments: 'M9 3h6M10 3v6L4 19a1.5 1.5 0 001.3 2h13.4a1.5 1.5 0 001.3-2L14 9V3',
  models: 'M12 8v5M12 16.5v.5M3 12a9 9 0 1018 0 9 9 0 00-18 0',
};

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css',
  host: { '(document:keydown)': 'onKey($event)' },
})
export class App {
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);
  private readonly updates = inject(SwUpdate, { optional: true });
  readonly searchBox = viewChild<ElementRef<HTMLInputElement>>('searchBox');

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects.split(/[?#]/)[0]),
    ),
    { initialValue: typeof location === 'undefined' ? '/' : location.pathname },
  );
  /** The animated landing page brings its own navigation, so the app chrome is hidden there. */
  readonly isLanding = computed(() => this.url() === '/');

  readonly groups: NavGroup[] = [
    { title: 'Overview', items: [{ path: '/dashboard', label: 'Dashboard', short: 'Home', icon: ICONS.dashboard, hint: 'KPIs, leaderboard, system status' }] },
    {
      title: 'Analysis',
      items: [
        { path: '/predict', label: 'Prediction', short: 'Predict', icon: ICONS.predict, hint: 'Run a trained model with SHAP' },
        { path: '/compare', label: 'Model comparison', short: 'Models', icon: ICONS.compare, hint: 'ROC, metrics, selection rule' },
        { path: '/explain', label: 'Explainable AI', short: 'XAI', icon: ICONS.explain, hint: 'SHAP and LIME per model' },
      ],
    },
    {
      title: 'Research',
      items: [
        { path: '/dataset', label: 'Dataset explorer', short: 'Data', icon: ICONS.dataset, hint: 'Pima data quality and 12 graphs' },
        { path: '/experiments', label: 'Experiments', short: 'Research', icon: ICONS.experiments, hint: 'Imbalance, features, robustness, CDC' },
        { path: '/models', label: 'Model information', short: 'Info', icon: ICONS.models, hint: 'Versions, hyper-parameters, history' },
      ],
    },
  ];
  readonly allItems = this.groups.flatMap((g) => g.items);
  readonly tabItems = this.allItems.slice(0, 4);

  readonly current = computed(() => {
    const u = this.url();
    const item = this.allItems.find((i) => u.startsWith(i.path));
    const group = this.groups.find((g) => g.items.includes(item!));
    return { label: item?.label ?? 'CHOPPER', section: group?.title ?? '' };
  });

  readonly collapsed = signal(this.readPref());
  readonly drawer = signal(false);
  readonly online = signal(typeof navigator === 'undefined' ? true : navigator.onLine);
  readonly installable = signal(false);
  readonly updateReady = signal(false);
  readonly status = signal<SystemStatus | null>(null);
  readonly query = signal('');
  readonly searchOpen = signal(false);
  readonly results = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return this.allItems;
    const score = (i: NavItem) => (i.label.toLowerCase().startsWith(q) ? 0 : i.label.toLowerCase().includes(q) ? 1 : i.hint.toLowerCase().split(/[\s,]+/).some((w) => w.startsWith(q)) ? 2 : 3);
    return this.allItems
      .filter((i) => i.label.toLowerCase().includes(q) || i.hint.toLowerCase().includes(q))
      .sort((a, b) => score(a) - score(b) || (b.hint.toLowerCase().indexOf(q) === 0 ? 1 : 0) - (a.hint.toLowerCase().indexOf(q) === 0 ? 1 : 0));
  });
  readonly allUp = computed(() => {
    const s = this.status();
    return !!s && s.backend === 'UP' && s.mlService === 'UP' && s.database === 'UP';
  });
  private installEvent?: InstallPromptEvent;

  constructor() {
    const destroy = inject(DestroyRef);
    if (typeof window !== 'undefined') {
      const on = () => { this.online.set(true); this.refreshStatus(); };
      const off = () => this.online.set(false);
      const install = (e: Event) => { e.preventDefault(); this.installEvent = e as InstallPromptEvent; this.installable.set(true); };
      const installed = () => this.installable.set(false);
      window.addEventListener('online', on);
      window.addEventListener('offline', off);
      window.addEventListener('beforeinstallprompt', install);
      window.addEventListener('appinstalled', installed);
      const timer = setInterval(() => !this.isLanding() && this.refreshStatus(), 60000);
      destroy.onDestroy(() => {
        window.removeEventListener('online', on);
        window.removeEventListener('offline', off);
        window.removeEventListener('beforeinstallprompt', install);
        window.removeEventListener('appinstalled', installed);
        clearInterval(timer);
      });
    }
    if (this.updates?.isEnabled) {
      this.updates.versionUpdates
        .pipe(filter((e): e is VersionReadyEvent => e.type === 'VERSION_READY'))
        .subscribe(() => this.updateReady.set(true));
    }
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => {
      this.drawer.set(false);
      this.searchOpen.set(false);
      if (!this.isLanding() && !this.status()) this.refreshStatus();
    });
  }

  refreshStatus(): void {
    this.api.status().subscribe({ next: (s) => this.status.set(s), error: () => this.status.set(null) });
  }

  toggleCollapse(): void {
    this.collapsed.set(!this.collapsed());
    try { localStorage.setItem('chopper.sidebar.collapsed', String(this.collapsed())); } catch { /* storage unavailable */ }
  }

  private readPref(): boolean {
    try { return localStorage.getItem('chopper.sidebar.collapsed') === 'true'; } catch { return false; }
  }

  openSearch(): void {
    this.searchOpen.set(true);
    setTimeout(() => this.searchBox()?.nativeElement.focus());
  }

  go(item: NavItem): void {
    this.query.set('');
    this.searchOpen.set(false);
    this.router.navigateByUrl(item.path);
  }

  onKey(e: KeyboardEvent): void {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !this.isLanding()) {
      e.preventDefault();
      this.openSearch();
    } else if (e.key === 'Escape') {
      this.searchOpen.set(false);
      this.drawer.set(false);
    }
  }

  onSearchEnter(): void {
    const first = this.results()[0];
    if (first) this.go(first);
  }

  async install(): Promise<void> {
    if (!this.installEvent) return;
    await this.installEvent.prompt();
    await this.installEvent.userChoice;
    this.installEvent = undefined;
    this.installable.set(false);
  }

  reload(): void {
    document.location.reload();
  }
}
