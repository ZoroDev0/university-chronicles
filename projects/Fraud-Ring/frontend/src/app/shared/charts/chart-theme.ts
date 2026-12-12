import type { EChartsCoreOption } from 'echarts/core';

/**
 * Chart colours resolved from CSS tokens at render time, so charts follow the theme.
 * Series hues come from the validated algorithm palette (see design-system.md);
 * the brand accent is only used for single-series charts.
 */
export interface ChartTokens {
  ink: string;
  ink2: string;
  ink3: string;
  grid: string;
  axis: string;
  surface: string;
  line: string;
  accent: string;
  series: Record<string, string>;
}

export function readChartTokens(): ChartTokens {
  const cs = getComputedStyle(document.documentElement);
  const v = (name: string) => cs.getPropertyValue(name).trim();
  return {
    ink: v('--ink'),
    ink2: v('--ink-2'),
    ink3: v('--ink-3'),
    grid: v('--chart-grid'),
    axis: v('--chart-axis'),
    surface: v('--surface-2'),
    line: v('--line-strong'),
    accent: v('--accent'),
    series: {
      DFS: v('--series-dfs'),
      BFS: v('--series-bfs'),
      DSU: v('--series-dsu'),
      BASELINE: v('--series-baseline'),
    },
  };
}

/** Fixed algorithm order — colour follows the entity, never its rank in a result. */
export const ALGORITHM_ORDER = ['DFS', 'BFS', 'DSU', 'BASELINE'] as const;

export function seriesColor(t: ChartTokens, algorithm: string): string {
  return t.series[algorithm.toUpperCase()] ?? t.ink3;
}

/** Shared recessive axis styling (thin, muted, dashed grid). */
export function axisStyle(t: ChartTokens, name?: string) {
  return {
    name,
    nameTextStyle: { color: t.ink3, fontFamily: 'IBM Plex Mono', fontSize: 10, padding: [0, 0, 0, 0] },
    axisLine: { lineStyle: { color: t.axis } },
    axisTick: { show: false },
    axisLabel: { color: t.ink3, fontFamily: 'IBM Plex Mono', fontSize: 10, hideOverlap: true },
    splitLine: { lineStyle: { color: t.grid, type: 'dashed' as const } },
  };
}

export function baseOption(t: ChartTokens, animate: boolean): EChartsCoreOption {
  return {
    backgroundColor: 'transparent',
    animation: animate,
    animationDuration: 420,
    textStyle: { fontFamily: 'Space Grotesk, system-ui, sans-serif', color: t.ink2 },
    tooltip: {
      backgroundColor: t.surface,
      borderColor: t.line,
      borderWidth: 1,
      padding: [8, 10],
      textStyle: { color: t.ink, fontSize: 12, fontFamily: 'IBM Plex Mono' },
      extraCssText: 'border-radius:4px;box-shadow:0 12px 28px rgba(0,0,0,.35);',
    },
    legend: {
      // Right-aligned so it never collides with the y-axis name drawn above the left axis.
      top: 0,
      right: 0,
      icon: 'roundRect',
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 16,
      textStyle: { color: t.ink2, fontFamily: 'IBM Plex Mono', fontSize: 11 },
    },
    grid: { top: 40, right: 16, bottom: 36, left: 56, containLabel: false },
  };
}
