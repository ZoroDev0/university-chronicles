import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./landing/landing.component').then((m) => m.LandingComponent), title: 'CHOPPER — Explainable Diabetes Risk Intelligence' },
  { path: 'dashboard', loadComponent: () => import('./pages/dashboard.component').then((m) => m.DashboardComponent), data: { section: 'Overview', label: 'Dashboard' }, title: 'CHOPPER — Dashboard' },
  { path: 'predict', loadComponent: () => import('./pages/predict.component').then((m) => m.PredictComponent), data: { section: 'Analysis', label: 'Prediction' }, title: 'CHOPPER — Prediction' },
  { path: 'compare', loadComponent: () => import('./pages/compare.component').then((m) => m.CompareComponent), data: { section: 'Analysis', label: 'Model comparison' }, title: 'CHOPPER — Model Comparison' },
  { path: 'explain', loadComponent: () => import('./pages/explain.component').then((m) => m.ExplainComponent), data: { section: 'Analysis', label: 'Explainable AI' }, title: 'CHOPPER — Explainable AI' },
  { path: 'dataset', loadComponent: () => import('./pages/dataset.component').then((m) => m.DatasetComponent), data: { section: 'Research', label: 'Dataset explorer' }, title: 'CHOPPER — Dataset Explorer' },
  { path: 'experiments', loadComponent: () => import('./pages/experiments.component').then((m) => m.ExperimentsComponent), data: { section: 'Research', label: 'Experiments' }, title: 'CHOPPER — Experiments' },
  { path: 'models', loadComponent: () => import('./pages/models.component').then((m) => m.ModelsComponent), data: { section: 'Research', label: 'Model information' }, title: 'CHOPPER — Model Information' },
  { path: '**', redirectTo: '' },
];
