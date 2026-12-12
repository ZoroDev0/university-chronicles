import { Injectable, computed, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { ApiProblemError, DatasetSummary } from '../models/api.models';
import { ApiClientService } from './api-client.service';

export type ThemeMode = 'dark' | 'light';

const KEY_THEME = 'fraudring.theme';
const KEY_MOTION = 'fraudring.reducedMotion';
const KEY_DATASET = 'fraudring.activeDatasetId';
/** Backend clamps dataset page size to 100. */
const CONTEXT_PAGE_SIZE = 100;

/**
 * Workspace-wide context: theme, motion preference and the *active dataset*.
 *
 * The dataset context list is owned exclusively by this service and always loaded with
 * its own unfiltered request. Feature pages must never push filtered or paginated lists
 * into it (that previously shrank the switcher and silently changed the active dataset).
 */
@Injectable({ providedIn: 'root' })
export class WorkspaceStateService {
  private readonly api = inject(ApiClientService);

  readonly theme = signal<ThemeMode>('dark');
  /** User override; when false the OS `prefers-reduced-motion` still applies. */
  readonly reducedMotionPreference = signal<boolean>(false);
  readonly systemReducedMotion = signal<boolean>(false);
  readonly reducedMotion = computed(() => this.reducedMotionPreference() || this.systemReducedMotion());

  readonly sidebarCollapsed = signal<boolean>(false);
  readonly mobileMenuOpen = signal<boolean>(false);

  readonly datasets = signal<DatasetSummary[]>([]);
  readonly datasetsTotal = signal(0);
  readonly datasetsStatus = signal<'idle' | 'loading' | 'ready' | 'error'>('idle');
  readonly datasetsError = signal<ApiProblemError | null>(null);
  readonly activeDatasetId = signal<string | null>(null);
  readonly activeDataset = computed(() => {
    const id = this.activeDatasetId();
    return this.datasets().find((d) => d.id === id) ?? null;
  });
  readonly readyDatasets = computed(() => this.datasets().filter((d) => d.status === 'READY'));

  private datasetsSub: Subscription | null = null;

  constructor() {
    this.restorePreferences();
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.systemReducedMotion.set(mq.matches);
      mq.addEventListener?.('change', (e) => {
        this.systemReducedMotion.set(e.matches);
        this.applyMotionAttr();
      });
      this.applyMotionAttr();
    }
  }

  /** Reloads the unfiltered dataset context (latest request wins). */
  refreshDatasets(): void {
    this.datasetsSub?.unsubscribe();
    this.datasetsStatus.set('loading');
    this.datasetsError.set(null);
    this.datasetsSub = this.api.listDatasets({ page: 0, size: CONTEXT_PAGE_SIZE }).subscribe({
      next: (res) => {
        this.datasets.set(res.data);
        this.datasetsTotal.set(res.page.totalElements);
        this.datasetsStatus.set('ready');
        this.reconcileActive();
      },
      error: (err: ApiProblemError) => {
        this.datasetsError.set(err);
        this.datasetsStatus.set('error');
      },
    });
  }

  setActiveDatasetId(id: string | null): void {
    this.activeDatasetId.set(id);
    try {
      if (id) localStorage.setItem(KEY_DATASET, id);
      else localStorage.removeItem(KEY_DATASET);
    } catch {
      /* storage unavailable (private mode) — context still works in memory */
    }
  }

  setTheme(mode: ThemeMode): void {
    this.theme.set(mode);
    document.documentElement.setAttribute('data-theme', mode);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mode === 'dark' ? '#0A0B0C' : '#F4F2EC');
    try {
      localStorage.setItem(KEY_THEME, mode);
    } catch {
      /* ignore */
    }
  }

  toggleTheme(): void {
    this.setTheme(this.theme() === 'dark' ? 'light' : 'dark');
  }

  setReducedMotion(enabled: boolean): void {
    this.reducedMotionPreference.set(enabled);
    this.applyMotionAttr();
    try {
      localStorage.setItem(KEY_MOTION, String(enabled));
    } catch {
      /* ignore */
    }
  }

  private applyMotionAttr(): void {
    document.documentElement.setAttribute('data-reduced-motion', String(this.reducedMotion()));
  }

  /** Keeps the active dataset valid: prefer the stored one, else the newest READY dataset. */
  private reconcileActive(): void {
    const list = this.datasets();
    const cur = this.activeDatasetId();
    if (cur && list.some((d) => d.id === cur)) return;
    // A stored id may point at a dataset beyond the first context page; only clear it when
    // we know the full list (total fits in one page).
    if (cur && this.datasetsTotal() > list.length) return;
    const fallback = list.find((d) => d.status === 'READY') ?? null;
    this.setActiveDatasetId(fallback?.id ?? null);
  }

  private restorePreferences(): void {
    let theme: ThemeMode = 'dark';
    try {
      const saved = localStorage.getItem(KEY_THEME);
      if (saved === 'light' || saved === 'dark') theme = saved;
      this.reducedMotionPreference.set(localStorage.getItem(KEY_MOTION) === 'true');
      const savedDs = localStorage.getItem(KEY_DATASET);
      if (savedDs) this.activeDatasetId.set(savedDs);
    } catch {
      /* ignore */
    }
    this.setTheme(theme);
  }
}
