import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiError, ApiService } from '../core/api.service';
import { AiInsight, AiStatus, FEATURE_SPECS, FeatureName, FeatureSpec, ModelSummary, PatientFeatures, PredictionResponse } from '../core/models';
import { PHOTOS, img } from '../shared/photos';
import { DisclaimerComponent, ErrorComponent, num, pct } from '../shared/ui';

type FeatureControls = Record<FeatureName, FormControl<number | null>>;
type Tab = 'why' | 'ai' | 'details';

export function buildPredictionForm() {
  const controls = {} as FeatureControls;
  for (const s of FEATURE_SPECS) {
    const v = [Validators.required, Validators.min(s.min), Validators.max(s.max)];
    if (s.integer) v.push(Validators.pattern(/^\d+$/));
    controls[s.name] = new FormControl<number | null>(null, v);
  }
  return new FormGroup({
    model: new FormControl<string | null>(null),
    features: new FormGroup(controls),
  });
}

/** Example input (a test-set-like profile) to make demonstrations quick; users can edit every field. */
export const EXAMPLE: PatientFeatures = {
  Pregnancies: 2, Glucose: 138, BloodPressure: 62, SkinThickness: 35, Insulin: 0, BMI: 33.6, DiabetesPedigreeFunction: 0.127, Age: 47,
};

interface Section { title: string; desc: string; icon: string; fields: FeatureName[] }

const SECTIONS: Section[] = [
  { title: 'Laboratory', desc: 'Oral glucose tolerance test — 2-hour results', icon: 'M9 3h6M10 3v6L4 19a1.5 1.5 0 001.3 2h13.4a1.5 1.5 0 001.3-2L14 9V3', fields: ['Glucose', 'Insulin'] },
  { title: 'Body measurements', desc: 'Taken at the clinic visit', icon: 'M12 4a2 2 0 100 4 2 2 0 000-4zM6 22l2-9-3-2 7-3 7 3-3 2 2 9', fields: ['BMI', 'BloodPressure', 'SkinThickness'] },
  { title: 'Profile & history', desc: 'Background risk information', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM4 21a8 8 0 0116 0', fields: ['Age', 'Pregnancies', 'DiabetesPedigreeFunction'] },
];

@Component({
  selector: 'app-predict',
  imports: [ReactiveFormsModule, DisclaimerComponent, ErrorComponent],
  templateUrl: './predict.component.html',
  styleUrl: './predict.component.css',
})
export class PredictComponent implements OnInit {
  private readonly api = inject(ApiService);
  readonly sections = SECTIONS;
  readonly specs: Record<FeatureName, FeatureSpec> = Object.fromEntries(FEATURE_SPECS.map((s) => [s.name, s])) as Record<FeatureName, FeatureSpec>;
  readonly form = buildPredictionForm();
  readonly models = signal<ModelSummary[]>([]);
  readonly loading = signal(false);
  readonly error = signal<ApiError | null>(null);
  readonly result = signal<PredictionResponse | null>(null);
  readonly tab = signal<Tab>('why');
  readonly notMeasured = signal<Partial<Record<FeatureName, boolean>>>({});
  readonly pct = pct;
  readonly num = num;
  readonly emptyPhoto = img(PHOTOS.glucoseMeter, 720, 420);

  readonly aiStatus = signal<AiStatus | null>(null);
  readonly ai = signal<AiInsight | null>(null);
  readonly aiLoading = signal(false);
  readonly aiError = signal<ApiError | null>(null);
  private lastRequest: { model: string | null; features: PatientFeatures } | null = null;

  /** Diverging SHAP bars (largest first), widths relative to the biggest contribution. */
  readonly bars = computed(() => {
    const ex = this.result()?.explanation;
    if (!ex) return null;
    const max = Math.max(...ex.contributions.map((c) => Math.abs(c.shapValue)), 1e-9);
    return ex.contributions.map((c) => ({ ...c, width: (Math.abs(c.shapValue) / max) * 100, up: c.shapValue > 0 }));
  });

  readonly drivers = computed(() => (this.bars() ?? []).slice(0, 3));

  readonly gauge = computed(() => {
    const r = this.result();
    if (!r) return null;
    const pt = (f: number) => {
      const a = Math.PI - f * Math.PI;
      return { x: 70 + 56 * Math.cos(a), y: 70 - 56 * Math.sin(a) };
    };
    const t = pt(r.threshold);
    const tIn = { x: 70 + 44 * Math.cos(Math.PI - r.threshold * Math.PI), y: 70 - 44 * Math.sin(Math.PI - r.threshold * Math.PI) };
    return { value: r.probability * 100, tick: { x1: tIn.x, y1: tIn.y, x2: t.x + (t.x - 70) * 0.14, y2: t.y + (t.y - 70) * 0.14 }, above: r.predictedClass === 1 };
  });

  ngOnInit(): void {
    this.api.models().subscribe({ next: (m) => this.models.set(m), error: () => this.models.set([]) });
    this.api.aiStatus().subscribe({ next: (s) => this.aiStatus.set(s), error: () => this.aiStatus.set(null) });
  }

  ctrl(name: FeatureName): FormControl<number | null> {
    return this.form.controls.features.controls[name];
  }

  invalid(name: FeatureName): boolean {
    const c = this.ctrl(name);
    return c.invalid && (c.touched || c.dirty);
  }

  toggleMissing(name: FeatureName, on: boolean): void {
    const c = this.ctrl(name);
    this.notMeasured.set({ ...this.notMeasured(), [name]: on });
    if (on) {
      c.setValue(0);
      c.disable();
    } else {
      c.enable();
      c.setValue(null);
    }
  }

  fillExample(): void {
    for (const s of FEATURE_SPECS) if (this.ctrl(s.name).disabled) this.ctrl(s.name).enable();
    this.form.controls.features.setValue({ ...EXAMPLE });
    this.notMeasured.set({});
    for (const s of FEATURE_SPECS) if (s.zeroMeansMissing && EXAMPLE[s.name] === 0) this.toggleMissing(s.name, true);
  }

  reset(): void {
    for (const s of FEATURE_SPECS) this.ctrl(s.name).enable();
    this.notMeasured.set({});
    this.form.reset();
    this.result.set(null);
    this.error.set(null);
    this.ai.set(null);
  }

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.error.set({ status: 400, title: 'Invalid input', detail: 'Please correct the highlighted fields.' });
      return;
    }
    const raw = this.form.getRawValue();
    const features = raw.features as PatientFeatures;
    this.loading.set(true);
    this.error.set(null);
    this.result.set(null);
    this.ai.set(null);
    this.aiError.set(null);
    this.tab.set('why');
    this.lastRequest = { model: raw.model, features };
    this.api.predict({ model: raw.model, features, topK: 8 }).subscribe({
      next: (r) => {
        this.result.set(r);
        this.loading.set(false);
      },
      error: (e: ApiError) => {
        this.error.set(e);
        this.loading.set(false);
      },
    });
  }

  openTab(t: Tab): void {
    this.tab.set(t);
    if (t === 'ai' && !this.ai() && !this.aiLoading()) this.generateAi();
  }

  generateAi(): void {
    if (!this.lastRequest) return;
    this.aiLoading.set(true);
    this.aiError.set(null);
    this.api.aiInsight(this.lastRequest.model, this.lastRequest.features).subscribe({
      next: (r) => {
        this.ai.set(r);
        this.aiLoading.set(false);
      },
      error: (e: ApiError) => {
        this.aiError.set(e);
        this.aiLoading.set(false);
      },
    });
  }

  sourceLabel(a: AiInsight): string {
    return a.source === 'gemini' ? `Generated by Google Gemini (${a.model})` : a.source === 'grok' ? `Generated by xAI Grok (${a.model})` : 'CHOPPER built-in explanation';
  }
}
