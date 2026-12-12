import { Component, inject } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <div class="toast-stack" aria-live="polite" aria-atomic="false">
      @for (toast of toasts.toasts(); track toast.id) {
        <div class="toast" [class]="'toast t-' + toast.level" [attr.role]="toast.level === 'danger' ? 'alert' : 'status'">
          <lucide-icon
            [name]="toast.level === 'success' ? 'check-circle-2' : toast.level === 'danger' ? 'alert-circle' : toast.level === 'warning' ? 'alert-triangle' : 'info'"
            [size]="16"
            [strokeWidth]="1.6"
            class="t-icon"
          />
          <div class="t-body">
            <strong>{{ toast.title }}</strong>
            @if (toast.detail) {
              <p>{{ toast.detail }}</p>
            }
          </div>
          <button type="button" class="btn btn-ghost btn-icon btn-sm" aria-label="Dismiss notification" (click)="toasts.dismiss(toast.id)">
            <lucide-icon name="x" [size]="14" />
          </button>
        </div>
      }
    </div>
  `,
  styles: `
    .toast-stack {
      position: fixed;
      right: 16px;
      bottom: 16px;
      z-index: 120;
      display: flex;
      flex-direction: column;
      gap: 8px;
      width: min(380px, calc(100vw - 32px));
      pointer-events: none;
    }
    .toast {
      pointer-events: auto;
      display: flex;
      gap: 10px;
      align-items: flex-start;
      padding: 10px 8px 10px 12px;
      background: var(--surface-2);
      border: 1px solid var(--line-strong);
      border-left: 2px solid var(--ink-3);
      border-radius: var(--r-2);
      box-shadow: var(--shadow-overlay);
      animation: rise-in var(--dur-3) var(--ease-out);
    }
    .t-success { border-left-color: var(--ok); .t-icon { color: var(--ok); } }
    .t-danger { border-left-color: var(--bad); .t-icon { color: var(--bad); } }
    .t-warning { border-left-color: var(--warn); .t-icon { color: var(--warn); } }
    .t-info { border-left-color: var(--info); .t-icon { color: var(--info); } }
    .t-icon { margin-top: 2px; flex-shrink: 0; }
    .t-body { flex: 1; min-width: 0; font-size: var(--fs-sm); }
    .t-body strong { display: block; font-weight: 600; }
    .t-body p { color: var(--ink-2); margin-top: 2px; overflow-wrap: anywhere; }
    @media (max-width: 760px) {
      .toast-stack { bottom: 76px; right: 12px; }
    }
  `,
})
export class ToastContainerComponent {
  readonly toasts = inject(ToastService);
}
