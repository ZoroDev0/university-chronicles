import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { WorkspaceStateService } from './core/services/workspace-state.service';
import { NAV_GROUPS } from './layout/nav';

describe('App root & routing', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('creates the root application shell', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('registers the landing route and every workstation route of the information architecture', () => {
    expect(routes.find((r) => r.path === '')).toBeTruthy();
    const appRoute = routes.find((r) => r.path === 'app');
    const childPaths = (appRoute?.children ?? []).map((c) => c.path).filter((p) => p !== '' && p !== '**');
    expect(childPaths).toEqual([
      'overview',
      'datasets',
      'imports',
      'quality',
      'explorer',
      'components',
      'algorithm-lab',
      'incremental',
      'benchmarks',
      'benchmarks/history',
      'analytics',
      'reports',
      'system',
      'settings',
    ]);
    expect(new Set(childPaths).size).toBe(childPaths.length);
  });

  it('every navigation entry points at a registered, lazily loaded route', () => {
    const children = routes.find((r) => r.path === 'app')?.children ?? [];
    for (const group of NAV_GROUPS) {
      for (const item of group.items) {
        const path = item.path.replace(/^\/app\//, '');
        const route = children.find((c) => c.path === path);
        expect(route, `route for ${item.path}`).toBeTruthy();
        expect(typeof route?.loadComponent).toBe('function');
      }
    }
  });

  it('toggles theme and reduced motion through WorkspaceStateService', () => {
    const state = TestBed.inject(WorkspaceStateService);
    state.setTheme('dark');
    expect(state.theme()).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    state.toggleTheme();
    expect(state.theme()).toBe('light');
    state.setReducedMotion(true);
    expect(state.reducedMotion()).toBe(true);
    state.setTheme('dark');
    state.setReducedMotion(false);
  });
});
