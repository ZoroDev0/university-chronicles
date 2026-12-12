import {
  AfterViewInit, Component, ElementRef, NgZone, OnDestroy, OnInit, computed, inject, signal, viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../core/api.service';
import { DISCLAIMER, Json } from '../core/models';
import { OrganScene } from './organ-scene';
import { ALL_PHOTOS, PHOTOS, Photo, img } from '../shared/photos';

interface ServiceCard { photo: Photo; category: string; title: string; link: string }
interface Bubble { photo: Photo; x: number; y: number; d: number; play?: boolean }
interface Finding { label: string; quote: string; who: string; meta: string; initials: string; color: string }

const MODEL_COLORS: Record<string, string> = {
  'Logistic Regression': '#5b8def', 'K-Nearest Neighbors': '#f0a35b', 'Decision Tree': '#59b37a',
  'Random Forest': '#e0607e', XGBoost: '#9a7be6', 'Support Vector Machine': '#8c6d5c',
};

@Component({
  selector: 'app-landing',
  imports: [RouterLink],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.css',
  host: { '(window:scroll)': 'onScroll()', '(window:resize)': 'onScroll()' },
})
export class LandingComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly zone = inject(NgZone);
  private readonly host = inject(ElementRef<HTMLElement>);

  readonly organCanvas = viewChild<ElementRef<HTMLCanvasElement>>('organ');
  readonly track = viewChild<ElementRef<HTMLElement>>('track');
  readonly heroEl = viewChild<ElementRef<HTMLElement>>('hero');
  readonly reviewsEl = viewChild<ElementRef<HTMLElement>>('reviews');
  readonly greenEl = viewChild<ElementRef<HTMLElement>>('green');

  readonly img = img;
  readonly P = PHOTOS;
  readonly credits = ALL_PHOTOS;
  readonly disclaimer = DISCLAIMER;

  // ---- intro (frames 0-2) -------------------------------------------------------------------
  readonly introDone = signal(false);
  readonly menuOpen = signal(false);

  // ---- service cards (frames 3-5) ------------------------------------------------------------
  readonly cards = signal<ServiceCard[]>([
    { photo: PHOTOS.consultation, category: 'SHAP · LIME', title: 'Explainable Predictions', link: '/explain' },
    { photo: PHOTOS.microscope, category: 'PIPELINE', title: 'Leakage-Free Training', link: '/models' },
    { photo: PHOTOS.testTube, category: 'DATASET', title: 'Clinical Measurements', link: '/dataset' },
    { photo: PHOTOS.bloodPressure, category: 'SCREENING', title: 'Recall-First Thresholds', link: '/compare' },
    { photo: PHOTOS.glucoseMeter, category: 'GLUCOSE', title: 'Glucose Analysis', link: '/predict' },
    { photo: PHOTOS.scientist, category: 'RESEARCH', title: 'Robustness Experiments', link: '/experiments' },
  ]);
  readonly dragX = signal(0);
  readonly dragging = signal(false);
  readonly cursor = signal({ x: 0, y: 0, show: false });
  private dragStart = { x: 0, base: 0, moved: 0 };

  // ---- bubbles (frames 6-7) ------------------------------------------------------------------
  readonly bubbles: Bubble[] = [
    { photo: PHOTOS.chart, x: 0, y: 30, d: 270 },
    { photo: PHOTOS.insulinPens, x: 250, y: 10, d: 150, play: true },
    { photo: PHOTOS.stethoscope, x: 330, y: 150, d: 145 },
    { photo: PHOTOS.flashMonitor, x: 430, y: 0, d: 145 },
    { photo: PHOTOS.petriDish, x: 470, y: 150, d: 145 },
    { photo: PHOTOS.nurseScrubs, x: 585, y: 5, d: 170 },
    { photo: PHOTOS.doctorCoat, x: 760, y: 0, d: 290, play: true },
    { photo: PHOTOS.bpGauge, x: 1060, y: 0, d: 140 },
    { photo: PHOTOS.prescription, x: 1060, y: 150, d: 140 },
    { photo: PHOTOS.bloodSample, x: 1210, y: 40, d: 220 },
    { photo: PHOTOS.fingerPrick, x: 1440, y: 10, d: 150, play: true },
    { photo: PHOTOS.insulinShot, x: 1460, y: 165, d: 130 },
  ];
  readonly bubbleShift = signal(0);
  readonly records = signal<number | null>(null);

  // ---- arc carousel (frames 8-9) -------------------------------------------------------------
  readonly findings = signal<Finding[]>([
    { label: 'FINDING', quote: 'Glucose is the most influential feature for every model we trained.', who: 'All six models', meta: 'SHAP analysis', initials: 'All', color: '#5b8def' },
    { label: 'FINDING', quote: 'Moving the threshold off 0.5 catches far more diabetic patients.', who: 'Threshold study', meta: 'Out-of-fold validation', initials: 'Th', color: '#e0607e' },
    { label: 'FINDING', quote: 'Calibration repairs the probabilities that class weighting distorts.', who: 'Calibration study', meta: 'Brier score', initials: 'Ca', color: '#9a7be6' },
    { label: 'FINDING', quote: 'Tree models add Glucose × BMI interactions on top of the main effects.', who: 'Random Forest', meta: 'SHAP interactions', initials: 'RF', color: '#59b37a' },
    { label: 'FINDING', quote: 'Model choice matters less here than the evaluation protocol.', who: 'Model comparison', meta: 'Bootstrap CIs', initials: 'Cm', color: '#f0a35b' },
  ]);
  readonly active = signal(0);
  private autoTimer?: ReturnType<typeof setInterval>;
  private paused = false;

  // ---- green section (frames 10-11) ----------------------------------------------------------
  readonly playing = signal(false);
  readonly frame = signal(0);
  readonly reel = [PHOTOS.bedside, PHOTOS.clinicCheck, PHOTOS.physician];
  readonly wave = signal(1);
  private reelTimer?: ReturnType<typeof setInterval>;

  private scene?: OrganScene;
  private observer?: IntersectionObserver;
  private ticking = false;

  readonly arcStyles = computed(() => {
    const n = this.findings().length;
    return this.findings().map((_, i) => {
      let o = i - this.active();
      if (o > n / 2) o -= n;
      if (o < -n / 2) o += n;
      const abs = Math.abs(o);
      return {
        transform: `translateX(calc(-50% + ${o * 270}px)) translateY(${abs * abs * 26 + abs * 10}px) rotate(${o * 9}deg)`,
        opacity: abs > 2.6 ? 0 : 1,
        zIndex: 10 - Math.round(abs),
      };
    });
  });

  ngOnInit(): void {
    forkJoin({ cmp: this.api.compare(), ds: this.api.datasetSummary() }).subscribe({
      next: ({ cmp, ds }) => {
        this.records.set(ds?.rows ?? null);
        this.findings.set(this.buildFindings(cmp));
      },
      error: () => undefined, // keep the non-numeric findings when the backend is unavailable
    });
  }

  ngAfterViewInit(): void {
    const canvas = this.organCanvas()?.nativeElement;
    this.zone.runOutsideAngular(() => {
      if (canvas) {
        try {
          this.scene = new OrganScene(canvas);
          this.scene.start();
        } catch {
          // canvas not supported (e.g. jsdom): the CSS gradient behind it stays visible
        }
      }
    });
    setTimeout(() => this.introDone.set(true), typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1700);
    this.observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add('in')),
      { threshold: 0.18 },
    );
    (this.host.nativeElement as HTMLElement).querySelectorAll('[data-reveal]').forEach((el) => this.observer!.observe(el));
    this.autoTimer = setInterval(() => !this.paused && this.next(), 4500);
    this.onScroll();
  }

  ngOnDestroy(): void {
    this.scene?.stop();
    this.observer?.disconnect();
    clearInterval(this.autoTimer);
    clearInterval(this.reelTimer);
  }

  private buildFindings(cmp: Json): Finding[] {
    const rows: Json[] = cmp?.comparison?.test_table ?? [];
    const shares: Record<string, Record<string, number>> = cmp?.comparison?.shap_importance_share ?? {};
    if (!rows.length) return this.findings();
    const pct = (v: number) => `${Math.round(v * 100)}%`;
    return rows.map((r, i) => {
      const s = shares[r.model] ?? {};
      const initials = r.model.split(/[\s-]+/).map((w: string) => w[0]).join('').slice(0, 3);
      const quote = i % 2 === 0
        ? `I flagged ${r.TP} of ${r.TP + r.FN} diabetic patients in the untouched test set.`
        : `Glucose drives ${pct(s['Glucose'] ?? 0)} of my decisions; BMI another ${pct(s['BMI'] ?? 0)}.`;
      return {
        label: i % 2 === 0 ? 'HELD-OUT TEST SET' : 'SHAP ANALYSIS',
        quote,
        who: r.model + (r.model === cmp.selection?.selected_display_name ? ' · selected' : ''),
        meta: `ROC-AUC ${(+r['ROC-AUC']).toFixed(3)}`,
        initials,
        color: MODEL_COLORS[r.model] ?? '#5b8def',
      };
    });
  }

  // ---------------------------------------------------------------- scroll / pointer
  onScroll(): void {
    if (this.ticking) return;
    this.ticking = true;
    requestAnimationFrame(() => {
      this.ticking = false;
      const vh = window.innerHeight;
      const hero = this.heroEl()?.nativeElement.getBoundingClientRect();
      if (hero) this.scene?.setScroll(Math.min(1, Math.max(0, -hero.top / hero.height)));
      const rv = this.reviewsEl()?.nativeElement.getBoundingClientRect();
      if (rv) {
        const p = Math.min(1, Math.max(0, (vh - rv.top) / (rv.height + vh)));
        this.bubbleShift.set(-p * 520);
      }
      const g = this.greenEl()?.nativeElement.getBoundingClientRect();
      if (g) {
        const p = Math.min(1, Math.max(0, (vh - g.top) / (g.height * 0.9)));
        this.wave.set(1 - p);
      }
    });
  }

  onPointer(e: PointerEvent): void {
    this.scene?.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
  }

  scrollTo(id: string): void {
    this.menuOpen.set(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ---------------------------------------------------------------- drag carousel
  private maxDrag(): number {
    const el = this.track()?.nativeElement;
    if (!el) return 0;
    const inner = el.firstElementChild as HTMLElement | null;
    return Math.max(0, (inner?.scrollWidth ?? 0) - el.clientWidth);
  }

  dragDown(e: PointerEvent): void {
    this.dragging.set(true);
    this.dragStart = { x: e.clientX, base: this.dragX(), moved: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  }

  dragMove(e: PointerEvent): void {
    const el = this.track()?.nativeElement;
    if (el) {
      const r = el.getBoundingClientRect();
      this.cursor.set({ x: e.clientX - r.left, y: e.clientY - r.top, show: true });
    }
    if (!this.dragging()) return;
    const dx = e.clientX - this.dragStart.x;
    this.dragStart.moved = Math.max(this.dragStart.moved, Math.abs(dx));
    const max = this.maxDrag();
    let x = this.dragStart.base + dx;
    if (x > 0) x = x * 0.3;
    if (x < -max) x = -max + (x + max) * 0.3;
    this.dragX.set(x);
  }

  dragUp(): void {
    if (!this.dragging()) return;
    this.dragging.set(false);
    this.dragX.set(Math.min(0, Math.max(-this.maxDrag(), this.dragX())));
  }

  /** Suppress navigation when the pointer gesture was a drag. */
  cardClick(e: Event): void {
    if (this.dragStart.moved > 6) e.preventDefault();
  }

  nudge(dir: number): void {
    this.dragX.set(Math.min(0, Math.max(-this.maxDrag(), this.dragX() - dir * 320)));
  }

  // ---------------------------------------------------------------- arc carousel
  next(): void {
    this.active.set((this.active() + 1) % this.findings().length);
  }

  prev(): void {
    const n = this.findings().length;
    this.active.set((this.active() - 1 + n) % n);
  }

  pause(p: boolean): void {
    this.paused = p;
  }

  // ---------------------------------------------------------------- "video" reel
  togglePlay(): void {
    const on = !this.playing();
    this.playing.set(on);
    clearInterval(this.reelTimer);
    if (on) this.reelTimer = setInterval(() => this.frame.set((this.frame() + 1) % this.reel.length), 2200);
  }
}
