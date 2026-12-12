import { AfterViewInit, Component, ElementRef, NgZone, OnDestroy, effect, inject, input, viewChild } from '@angular/core';
import { BarChart, LineChart, ScatterChart } from 'echarts/charts';
import {
  DataZoomComponent,
  GridComponent,
  LegendComponent,
  MarkLineComponent,
  TooltipComponent,
} from 'echarts/components';
import * as echarts from 'echarts/core';
import type { EChartsCoreOption } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { WorkspaceStateService } from '../../core/services/workspace-state.service';
import { ChartTokens, baseOption, readChartTokens } from '../charts/chart-theme';

// Modular registration: only the chart types this product uses ship in the bundle.
echarts.use([BarChart, LineChart, ScatterChart, GridComponent, TooltipComponent, LegendComponent, MarkLineComponent, DataZoomComponent, CanvasRenderer]);

export type ChartSpec = (tokens: ChartTokens) => EChartsCoreOption;

/**
 * ECharts host. Receives a spec *function* so colours are re-resolved from CSS tokens on
 * every theme change. Rendering runs outside Angular's zone (no change detection on
 * ECharts' animation frames); the instance and ResizeObserver are disposed on destroy.
 */
@Component({
  selector: 'app-chart',
  standalone: true,
  template: `<div #host class="chart-host" role="img" [attr.aria-label]="ariaLabel()" [style.height.px]="height()"></div>`,
  styles: `
    :host { display: block; min-width: 0; }
    .chart-host { width: 100%; }
  `,
})
export class EchartCanvasComponent implements AfterViewInit, OnDestroy {
  readonly spec = input.required<ChartSpec>();
  readonly height = input(280);
  readonly ariaLabel = input('Chart');

  private readonly host = viewChild.required<ElementRef<HTMLDivElement>>('host');
  private readonly state = inject(WorkspaceStateService);
  private readonly zone = inject(NgZone);
  private chart: echarts.ECharts | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private resizeFrame = 0;

  constructor() {
    effect(() => {
      const spec = this.spec();
      this.state.theme();
      const animate = !this.state.reducedMotion();
      if (this.chart) this.render(spec, animate);
    });
  }

  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => {
      this.chart = echarts.init(this.host().nativeElement, undefined, { renderer: 'canvas' });
      this.render(this.spec(), !this.state.reducedMotion());
      this.resizeObserver = new ResizeObserver(() => {
        cancelAnimationFrame(this.resizeFrame);
        this.resizeFrame = requestAnimationFrame(() => this.chart?.resize());
      });
      this.resizeObserver.observe(this.host().nativeElement);
    });
  }

  private render(spec: ChartSpec, animate: boolean): void {
    // Theme attribute is applied synchronously; read tokens on the next frame to be safe.
    requestAnimationFrame(() => {
      if (!this.chart) return;
      const tokens = readChartTokens();
      const option = mergeOption(baseOption(tokens, animate), spec(tokens));
      this.zone.runOutsideAngular(() => this.chart?.setOption(option, true));
    });
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.resizeFrame);
    this.resizeObserver?.disconnect();
    this.chart?.dispose();
    this.chart = null;
  }
}

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;

/**
 * Merge a chart spec over the themed base option. Top-level objects that both define
 * (legend, grid, tooltip, textStyle) are merged one level deep, so a spec that only sets
 * `legend.data` keeps the theme's legend position, icon and typography.
 */
export function mergeOption(base: Record<string, unknown>, spec: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(spec)) {
    const b = base[k];
    out[k] = isPlainObject(b) && isPlainObject(v) ? { ...b, ...v } : v;
  }
  return out;
}
