import { AfterViewInit, Component, ElementRef, NgZone, OnDestroy, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiError, ApiService } from '../core/api.service';
import { Json, SystemStatus } from '../core/models';
import { OrganScene } from '../landing/organ-scene';
import { PHOTOS, Photo, img } from '../shared/photos';
import { DisclaimerComponent, ErrorComponent, LoadingComponent, num, pct } from '../shared/ui';

interface Tile { key: string; label: string; caption: string; fmt: 'pct' | 'num' }
interface Explore { photo: Photo; cat: string; title: string; link: string }

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, DisclaimerComponent, ErrorComponent, LoadingComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly zone = inject(NgZone);
  readonly organ = viewChild<ElementRef<HTMLCanvasElement>>('organ');

  readonly status = signal<SystemStatus | null>(null);
  readonly compare = signal<Json | null>(null);
  readonly loading = signal(true);
  readonly error = signal<ApiError | null>(null);
  readonly pct = pct;
  readonly num = num;
  readonly img = img;
  private scene?: OrganScene;

  readonly tiles: Tile[] = [
    { key: 'recall', label: 'Recall', caption: 'diabetic patients detected', fmt: 'pct' },
    { key: 'specificity', label: 'Specificity', caption: 'non-diabetic correctly cleared', fmt: 'pct' },
    { key: 'roc_auc', label: 'ROC-AUC', caption: 'ranking quality', fmt: 'num' },
    { key: 'precision', label: 'Precision', caption: 'positive predictions correct', fmt: 'pct' },
    { key: 'f1', label: 'F1-score', caption: 'precision–recall balance', fmt: 'num' },
    { key: 'accuracy', label: 'Accuracy', caption: 'all test patients', fmt: 'pct' },
    { key: 'pr_auc', label: 'PR-AUC', caption: 'imbalance-aware ranking', fmt: 'num' },
    { key: 'brier', label: 'Brier score', caption: 'probability error (lower is better)', fmt: 'num' },
  ];

  readonly explore: Explore[] = [
    { photo: PHOTOS.glucoseMeter, cat: 'PREDICT', title: 'Run a prediction', link: '/predict' },
    { photo: PHOTOS.consultation, cat: 'SHAP · LIME', title: 'Explainable AI', link: '/explain' },
    { photo: PHOTOS.bloodPressure, cat: 'EVALUATION', title: 'Compare models', link: '/compare' },
    { photo: PHOTOS.testTube, cat: 'DATA', title: 'Dataset explorer', link: '/dataset' },
    { photo: PHOTOS.scientist, cat: 'RESEARCH', title: 'Experiments', link: '/experiments' },
    { photo: PHOTOS.chart, cat: 'REGISTRY', title: 'Model information', link: '/models' },
  ];

  readonly sel = computed<Json>(() => this.compare()?.selection?.selected_test_metrics ?? {});
  readonly leaderboard = computed(() => {
    const c = this.compare();
    if (!c) return [];
    const names: Record<string, string> = Object.fromEntries((c.comparison.test_table as Json[]).map((r) => [r.model, r.model]));
    const comp: Record<string, number> = c.selection.composite ?? {};
    const display: Record<string, string> = {
      logistic_regression: 'Logistic Regression', knn: 'K-Nearest Neighbors', decision_tree: 'Decision Tree',
      random_forest: 'Random Forest', xgboost: 'XGBoost', svm: 'Support Vector Machine',
    };
    const vals = Object.values(comp);
    const lo = Math.min(...vals) - 0.01;
    const hi = Math.max(...vals);
    return Object.entries(comp)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => {
        const name = display[k] ?? k;
        const row = (c.comparison.test_table as Json[]).find((r) => r.model === (names[name] ?? name));
        return { key: k, name, composite: v, width: ((v - lo) / (hi - lo)) * 100, auc: row?.['ROC-AUC'], selected: k === c.selection.selected_model };
      });
  });

  value(t: Tile): string {
    const v = this.sel()[t.key];
    return v == null ? '–' : t.fmt === 'pct' ? pct(v) : num(v);
  }

  bar(t: Tile): number {
    const v = this.sel()[t.key];
    if (v == null) return 0;
    return t.key === 'brier' ? Math.max(0, (1 - v / 0.25)) * 100 : v * 100;
  }

  ngOnInit(): void {
    this.api.status().subscribe({ next: (s) => this.status.set(s), error: () => undefined });
    this.api.compare().subscribe({
      next: (c) => { this.compare.set(c); this.loading.set(false); },
      error: (e: ApiError) => { this.error.set(e); this.loading.set(false); },
    });
  }

  ngAfterViewInit(): void {
    const canvas = this.organ()?.nativeElement;
    if (!canvas) return;
    this.zone.runOutsideAngular(() => {
      try {
        this.scene = new OrganScene(canvas);
        this.scene.start();
      } catch {
        // canvas unavailable (unit tests)
      }
    });
  }

  ngOnDestroy(): void {
    this.scene?.stop();
  }

  pointer(e: PointerEvent): void {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    this.scene?.setPointer(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
  }
}
