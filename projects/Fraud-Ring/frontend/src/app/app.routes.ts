import { Routes } from '@angular/router';

const t = (s: string) => `${s} — FRAUD / RING`;

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'FRAUD / RING — Graph connectivity investigation',
    loadComponent: () => import('./features/landing/landing-page.component').then((m) => m.LandingPageComponent),
  },
  {
    path: 'app',
    loadComponent: () => import('./layout/workstation-shell.component').then((m) => m.WorkstationShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'overview' },
      {
        path: 'overview',
        title: t('Overview'),
        data: { crumb: ['Overview'] },
        loadComponent: () => import('./features/overview/overview.component').then((m) => m.OverviewComponent),
      },
      {
        path: 'datasets',
        title: t('Datasets'),
        data: { crumb: ['Data', 'Datasets'] },
        loadComponent: () => import('./features/datasets/datasets.component').then((m) => m.DatasetsComponent),
      },
      {
        path: 'imports',
        title: t('Imports'),
        data: { crumb: ['Data', 'Imports'] },
        loadComponent: () => import('./features/imports/imports.component').then((m) => m.ImportsComponent),
      },
      {
        path: 'quality',
        title: t('Data quality'),
        data: { crumb: ['Data', 'Data quality'] },
        loadComponent: () => import('./features/quality/quality.component').then((m) => m.QualityComponent),
      },
      {
        path: 'explorer',
        title: t('Graph explorer'),
        data: { crumb: ['Investigation', 'Graph explorer'] },
        loadComponent: () =>
          import('./features/graph-explorer/graph-explorer.component').then((m) => m.GraphExplorerComponent),
      },
      {
        path: 'components',
        title: t('Component analysis'),
        data: { crumb: ['Investigation', 'Component analysis'] },
        loadComponent: () => import('./features/components/components.component').then((m) => m.ComponentsComponent),
      },
      {
        path: 'algorithm-lab',
        title: t('Algorithm lab'),
        data: { crumb: ['Investigation', 'Algorithm lab'] },
        loadComponent: () =>
          import('./features/algorithm-lab/algorithm-lab.component').then((m) => m.AlgorithmLabComponent),
      },
      {
        path: 'incremental',
        title: t('Incremental connectivity'),
        data: { crumb: ['Investigation', 'Incremental connectivity'] },
        loadComponent: () => import('./features/incremental/incremental.component').then((m) => m.IncrementalComponent),
      },
      {
        path: 'benchmarks',
        title: t('Benchmark center'),
        data: { crumb: ['Experiments', 'Benchmark center'] },
        loadComponent: () =>
          import('./features/benchmark-center/benchmark-center.component').then((m) => m.BenchmarkCenterComponent),
      },
      {
        path: 'benchmarks/history',
        title: t('Benchmark history'),
        data: { crumb: ['Experiments', 'Benchmark history'] },
        loadComponent: () =>
          import('./features/benchmark-history/benchmark-history.component').then((m) => m.BenchmarkHistoryComponent),
      },
      {
        path: 'analytics',
        title: t('Analytics'),
        data: { crumb: ['Experiments', 'Analytics'] },
        loadComponent: () => import('./features/analytics/analytics.component').then((m) => m.AnalyticsComponent),
      },
      {
        path: 'reports',
        title: t('Reports'),
        data: { crumb: ['Outputs', 'Reports'] },
        loadComponent: () => import('./features/reports/reports.component').then((m) => m.ReportsComponent),
      },
      {
        path: 'system',
        title: t('System status'),
        data: { crumb: ['System', 'Status'] },
        loadComponent: () =>
          import('./features/system/system-environment.component').then((m) => m.SystemEnvironmentComponent),
      },
      {
        path: 'settings',
        title: t('Settings'),
        data: { crumb: ['System', 'Settings'] },
        loadComponent: () => import('./features/settings/settings.component').then((m) => m.SettingsComponent),
      },
      { path: '**', redirectTo: 'overview' },
    ],
  },
  { path: '**', redirectTo: '' },
];
