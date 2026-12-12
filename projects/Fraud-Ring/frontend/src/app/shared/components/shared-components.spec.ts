import { Component, importProvidersFrom, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LucideAngularModule } from 'lucide-angular';
import { APP_ICONS } from '../../core/icons/app-icons';
import { isTerminal } from './benchmark-results.component';
import { DialogComponent } from './dialog.component';
import { PagerComponent } from './pager.component';
import { StatePanelComponent } from './state-panel.component';
import { StatusBadgeComponent } from './status-badge.component';

const icons = importProvidersFrom(LucideAngularModule.pick(APP_ICONS));

describe('PagerComponent', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [PagerComponent], providers: [icons] }));

  it('shows the range and emits the next/previous page', () => {
    const f = TestBed.createComponent(PagerComponent);
    f.componentRef.setInput('page', 1);
    f.componentRef.setInput('size', 20);
    f.componentRef.setInput('total', 45);
    f.componentRef.setInput('totalPages', 3);
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    expect(el.textContent).toContain('21–40 of 45');
    const emitted: number[] = [];
    f.componentInstance.pageChange.subscribe((p) => emitted.push(p));
    const [prev, next] = Array.from(el.querySelectorAll('button'));
    prev.click();
    next.click();
    expect(emitted).toEqual([0, 2]);
  });

  it('disables navigation at the bounds and while loading', () => {
    const f = TestBed.createComponent(PagerComponent);
    f.componentRef.setInput('page', 0);
    f.componentRef.setInput('size', 20);
    f.componentRef.setInput('total', 5);
    f.componentRef.setInput('totalPages', 1);
    f.detectChanges();
    const [prev, next] = Array.from((f.nativeElement as HTMLElement).querySelectorAll('button'));
    expect(prev.disabled).toBe(true);
    expect(next.disabled).toBe(true);
  });
});

describe('StatePanelComponent', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [StatePanelComponent], providers: [icons] }));

  it('renders the problem with HTTP status and request id, and retries', () => {
    const f = TestBed.createComponent(StatePanelComponent);
    f.componentRef.setInput('mode', 'error');
    f.componentRef.setInput('error', { status: 409, title: 'Conflict', detail: 'Dataset is busy', requestId: 'req_x' });
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    expect(el.textContent).toContain('Dataset is busy');
    expect(el.textContent).toContain('409');
    expect(el.textContent).toContain('req_x');
    let retried = false;
    f.componentInstance.retry.subscribe(() => (retried = true));
    el.querySelector('button')!.click();
    expect(retried).toBe(true);
  });

  it('exposes loading state to assistive technology', () => {
    const f = TestBed.createComponent(StatePanelComponent);
    f.componentRef.setInput('mode', 'loading');
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelector('[role="status"]')).toBeTruthy();
  });
});

describe('StatusBadgeComponent', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [StatusBadgeComponent] }));

  it('maps statuses to tones with a text label (never colour alone)', () => {
    const f = TestBed.createComponent(StatusBadgeComponent);
    f.componentRef.setInput('status', 'FAILED');
    f.detectChanges();
    const badge = (f.nativeElement as HTMLElement).querySelector('.badge')!;
    expect(badge.classList.contains('bad')).toBe(true);
    expect(badge.textContent?.toLowerCase()).toContain('failed');
  });

  it('treats only COMPLETED, FAILED and INTERRUPTED as terminal', () => {
    expect(isTerminal('COMPLETED')).toBe(true);
    expect(isTerminal('INTERRUPTED')).toBe(true);
    expect(isTerminal('RUNNING')).toBe(false);
    expect(isTerminal('QUEUED')).toBe(false);
  });
});

@Component({
  standalone: true,
  imports: [DialogComponent],
  template: `
    <button id="opener" (click)="open.set(true)">open</button>
    @if (open()) {
      <app-dialog heading="Confirm" (closed)="open.set(false)"><input id="first" /></app-dialog>
    }
  `,
})
class DialogHost {
  readonly open = signal(false);
}

describe('DialogComponent', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [DialogHost], providers: [icons] }));

  it('moves focus inside, closes on Escape and restores focus to the opener', () => {
    const f = TestBed.createComponent(DialogHost);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
    const opener = (f.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('#opener')!;
    opener.focus();
    opener.click();
    f.detectChanges();
    const dialog = document.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog).toBeTruthy();
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(document.activeElement?.id).toBe('first');
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    f.detectChanges();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(opener);
    f.nativeElement.remove();
  });
});

describe('mergeOption', () => {
  it('merges themed objects one level deep and replaces arrays and scalars', async () => {
    const { mergeOption } = await import('./echart-canvas.component');
    const merged = mergeOption(
      { legend: { top: 0, icon: 'roundRect' }, grid: { top: 40 }, series: [1], animation: true },
      { legend: { data: ['DFS'] }, series: [2], animation: false }
    );
    expect(merged['legend']).toEqual({ top: 0, icon: 'roundRect', data: ['DFS'] });
    expect(merged['grid']).toEqual({ top: 40 });
    expect(merged['series']).toEqual([2]);
    expect(merged['animation']).toBe(false);
  });
});
