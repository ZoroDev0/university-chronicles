import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-loading-spinner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="wrap" [class.inline]="inline()" role="status" [attr.aria-label]="label()">
      <span class="ring"></span>
      @if (label() && !inline()) { <span class="label">{{ label() }}</span> }
    </div>
  `,
  styles: `
    .wrap { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; padding: 64px 0; color: var(--text-muted); }
    .wrap.inline { padding: 0; display: inline-flex; }
    .ring { width: 42px; height: 42px; border-radius: 50%; border: 3px solid rgba(255,255,255,.12); border-top-color: var(--accent); animation: spin .8s linear infinite; }
    .inline .ring { width: 18px; height: 18px; border-width: 2px; }
    .label { font-size: .9rem; }
    @keyframes spin { to { transform: rotate(360deg); } }
  `,
})
export class LoadingSpinnerComponent {
  readonly label = input('Loading…');
  readonly inline = input(false);
}

@Component({
  selector: 'app-empty-state',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="state">
      <div class="icon"><app-icon [name]="icon()" [size]="34" /></div>
      <h3>{{ title() }}</h3>
      @if (message()) { <p>{{ message() }}</p> }
      <ng-content />
    </div>
  `,
  styleUrl: './states.scss',
})
export class EmptyStateComponent {
  readonly icon = input('film');
  readonly title = input.required<string>();
  readonly message = input('');
}

@Component({
  selector: 'app-error-state',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="state error" role="alert">
      <div class="icon"><app-icon name="alert" [size]="34" /></div>
      <h3>{{ title() }}</h3>
      <p>{{ message() }}</p>
      @if (retryable()) {
        <button type="button" class="btn btn-ghost" (click)="retry.emit()">
          <app-icon name="refresh" /> Try again
        </button>
      }
    </div>
  `,
  styleUrl: './states.scss',
})
export class ErrorStateComponent {
  readonly title = input('Something went wrong');
  readonly message = input('We could not load this content.');
  readonly retryable = input(true);
  readonly retry = output<void>();
}
