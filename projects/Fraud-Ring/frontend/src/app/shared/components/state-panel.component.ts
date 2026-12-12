import { Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { ApiProblemError } from '../../core/models/api.models';

/**
 * One component for the three non-data states every view needs: loading (layout-stable
 * skeletons), error (problem title/detail/request id + retry) and empty (explanation + CTA).
 */
@Component({
  selector: 'app-state-panel',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    @switch (mode()) {
      @case ('loading') {
        <div class="sp sp-loading" role="status" aria-live="polite" [style.min-height.px]="minHeight()">
          <span class="sr-only">{{ title() || 'Loading' }}</span>
          @switch (skeleton()) {
            @case ('table') {
              <div class="sk-table" aria-hidden="true">
                @for (r of rows; track r) {
                  <div class="sk-row">
                    <div class="skeleton" style="width: 28%"></div>
                    <div class="skeleton" style="width: 14%"></div>
                    <div class="skeleton" style="width: 18%"></div>
                    <div class="skeleton" style="width: 10%"></div>
                  </div>
                }
              </div>
            }
            @case ('chart') {
              <div class="sk-chart" aria-hidden="true">
                @for (h of bars; track $index) {
                  <div class="skeleton" [style.height.%]="h"></div>
                }
              </div>
            }
            @default {
              <div class="sk-block" aria-hidden="true">
                <div class="skeleton" style="width: 32%; height: 12px"></div>
                <div class="skeleton" style="width: 100%; height: 36px"></div>
                <div class="skeleton" style="width: 76%; height: 12px"></div>
              </div>
            }
          }
        </div>
      }
      @case ('error') {
        <div class="sp sp-message sp-error" role="alert" [style.min-height.px]="minHeight()">
          <lucide-icon [name]="error()?.unreachable ? 'server' : 'alert-triangle'" [size]="18" [strokeWidth]="1.5" class="sp-icon" />
          <div class="sp-copy">
            <h3>{{ error()?.title || title() || 'Request failed' }}</h3>
            <p>{{ error()?.detail || description() }}</p>
            @if (error()?.fieldErrors?.length) {
              <ul class="sp-fields">
                @for (fe of error()!.fieldErrors!; track fe.field) {
                  <li><span class="mono">{{ fe.field }}</span> — {{ fe.message }}</li>
                }
              </ul>
            }
            @if (error()?.status && error()!.status > 0) {
              <span class="sp-meta mono">HTTP {{ error()!.status }}@if (error()?.requestId) { · {{ error()!.requestId }} }</span>
            }
          </div>
          @if (retryable()) {
            <button type="button" class="btn btn-sm" (click)="retry.emit()">
              <lucide-icon name="refresh-cw" [size]="13" [strokeWidth]="1.6" /> Retry
            </button>
          }
        </div>
      }
      @default {
        <div class="sp sp-message" [style.min-height.px]="minHeight()">
          <lucide-icon [name]="icon()" [size]="18" [strokeWidth]="1.5" class="sp-icon" />
          <div class="sp-copy">
            <h3>{{ title() }}</h3>
            @if (description()) {
              <p>{{ description() }}</p>
            }
          </div>
          <div class="sp-actions"><ng-content /></div>
        </div>
      }
    }
  `,
  styles: `
    :host { display: block; }
    .sp { display: flex; }
    .sp-loading { flex-direction: column; justify-content: center; padding: var(--sp-4); }
    .sk-table { display: flex; flex-direction: column; gap: 0; width: 100%; }
    .sk-row { display: flex; gap: 16px; padding: 12px 0; border-bottom: 1px solid var(--line-faint); }
    .sk-row .skeleton { height: 11px; }
    .sk-chart { display: flex; align-items: flex-end; gap: 10px; height: 180px; padding: 0 8px; border-bottom: 1px solid var(--line); }
    .sk-chart .skeleton { flex: 1; border-radius: 2px 2px 0 0; }
    .sk-block { display: flex; flex-direction: column; gap: 10px; }
    .sp-message {
      align-items: flex-start;
      gap: 14px;
      padding: var(--sp-6) var(--sp-5);
      border: 1px dashed var(--line-strong);
      border-radius: var(--r-3);
      flex-wrap: wrap;
    }
    .sp-icon { color: var(--ink-3); flex-shrink: 0; margin-top: 2px; }
    .sp-copy { flex: 1; min-width: 200px; }
    .sp-copy h3 { font-size: var(--fs-md); font-weight: 600; margin-bottom: 4px; }
    .sp-copy p { color: var(--ink-2); font-size: var(--fs-sm); max-width: 70ch; }
    .sp-error { border-style: solid; border-color: color-mix(in srgb, var(--bad) 35%, var(--line)); background: var(--bad-wash); }
    .sp-error .sp-icon { color: var(--bad); }
    .sp-meta { display: inline-block; margin-top: 8px; font-size: var(--fs-2xs); color: var(--ink-3); }
    .sp-fields { margin: 8px 0 0; padding-left: 18px; font-size: var(--fs-sm); color: var(--ink-2); }
    .sp-actions:empty { display: none; }
    .sp-actions { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
  `,
})
export class StatePanelComponent {
  readonly mode = input<'loading' | 'error' | 'empty'>('empty');
  readonly skeleton = input<'table' | 'chart' | 'block'>('block');
  readonly error = input<ApiProblemError | null>(null);
  readonly title = input('');
  readonly description = input('');
  readonly icon = input('info');
  readonly retryable = input(true);
  readonly minHeight = input(0);
  readonly retry = output<void>();

  protected readonly rows = [1, 2, 3, 4, 5];
  protected readonly bars = [38, 64, 52, 80, 44, 70, 30, 58];
}
