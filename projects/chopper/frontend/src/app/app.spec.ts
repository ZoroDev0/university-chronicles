import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { App } from './app';

@Component({ template: '<p>page</p>' })
class Stub {}

describe('App shell', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([{ path: '', component: Stub }, { path: 'dashboard', component: Stub }]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('hides the app navigation on the landing page', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('aside.sidebar')).toBeNull();
  });

  it('renders navigation to every page elsewhere', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/dashboard');
    await fixture.whenStable();
    fixture.detectChanges();
    const links = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.side-nav a')).map((a) => a.textContent?.trim());
    expect(links).toEqual(['Dashboard', 'Prediction', 'Model comparison', 'Explainable AI', 'Dataset explorer', 'Experiments', 'Model information']);
    expect((fixture.nativeElement as HTMLElement).querySelector('.crumb-page')?.textContent).toContain('Dashboard');
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('nav.tabbar a').length).toBe(4);
  });
});
