import { Component, ElementRef, OnDestroy, effect, input, viewChild } from '@angular/core';
import { Chart, ChartConfiguration, registerables } from 'chart.js';

Chart.register(...registerables);
Chart.defaults.font.family = "'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', sans-serif";
Chart.defaults.color = '#4a4f59';
Chart.defaults.borderColor = '#eceff3';
Chart.defaults.plugins.legend.labels.usePointStyle = true;

/** Minimal reusable Chart.js wrapper: re-renders whenever the config input changes. */
@Component({
  selector: 'app-chart',
  template: `<div class="chart-box" [style.height.px]="height()"><canvas #canvas></canvas></div>`,
  styles: `.chart-box { position: relative; width: 100%; }`,
})
export class ChartComponent implements OnDestroy {
  readonly config = input.required<ChartConfiguration>();
  readonly height = input(320);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private chart?: Chart;

  constructor() {
    effect(() => {
      const cfg = this.config();
      const el = this.canvas().nativeElement;
      this.chart?.destroy();
      if (typeof window === 'undefined' || !el.getContext) return;
      try {
        this.chart = new Chart(el, { ...cfg, options: { responsive: true, maintainAspectRatio: false, ...cfg.options } });
      } catch {
        // canvas unavailable (e.g. jsdom in unit tests) – charts are non-essential for tests
      }
    });
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }
}

export const MODEL_COLORS: Record<string, string> = {
  logistic_regression: '#1f77b4',
  knn: '#ff7f0e',
  decision_tree: '#2ca02c',
  random_forest: '#d62728',
  xgboost: '#9467bd',
  svm: '#8c564b',
};
