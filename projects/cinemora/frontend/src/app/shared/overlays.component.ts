import { ChangeDetectionStrategy, Component, HostListener, inject } from '@angular/core';
import { ConfirmService, ToastService } from '../core/services/ui.services';
import { IconComponent } from './icon.component';

/** App-wide confirmation dialog driven by ConfirmService. */
@Component({
  selector: 'app-confirm-dialog',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (confirm.request(); as req) {
      <div class="backdrop" (click)="confirm.answer(false)"></div>
      <div class="dialog" role="alertdialog" aria-modal="true" [attr.aria-label]="req.title">
        <div class="head" [class.danger]="req.danger">
          <app-icon [name]="req.danger ? 'alert' : 'info'" [size]="24" />
          <h3>{{ req.title }}</h3>
        </div>
        <p>{{ req.message }}</p>
        <div class="actions">
          <button type="button" class="btn btn-ghost" (click)="confirm.answer(false)">Cancel</button>
          <button type="button" class="btn" [class.btn-primary]="true" (click)="confirm.answer(true)" autofocus>
            {{ req.confirmLabel ?? 'Confirm' }}
          </button>
        </div>
      </div>
    }
  `,
  styles: `
    .backdrop { position: fixed; inset: 0; background: rgba(0,0,0,.7); backdrop-filter: blur(4px); z-index: 1000; animation: fade .2s; }
    .dialog { position: fixed; z-index: 1001; top: 50%; left: 50%; transform: translate(-50%,-50%); width: min(440px, calc(100vw - 32px));
      background: var(--surface); border: 1px solid var(--border-strong); border-radius: var(--radius-lg); padding: 26px; box-shadow: var(--shadow); animation: pop .22s var(--ease); }
    .head { display: flex; align-items: center; gap: 12px; color: var(--text-muted); }
    .head.danger { color: #ff6b78; }
    h3 { margin: 0; color: var(--text); font-size: 1.2rem; }
    p { color: var(--text-muted); margin: 14px 0 24px; }
    .actions { display: flex; justify-content: flex-end; gap: 10px; }
    @keyframes fade { from { opacity: 0; } }
    @keyframes pop { from { opacity: 0; transform: translate(-50%,-46%) scale(.97); } }
  `,
})
export class ConfirmDialogComponent {
  protected readonly confirm = inject(ConfirmService);

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.confirm.request()) this.confirm.answer(false);
  }
}

@Component({
  selector: 'app-toasts',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="stack" aria-live="polite">
      @for (t of toasts.toasts(); track t.id) {
        <div class="toast" [class]="'toast ' + t.kind">
          <app-icon [name]="t.kind === 'success' ? 'check' : t.kind === 'error' ? 'alert' : 'info'" [size]="18" />
          <span>{{ t.message }}</span>
          <button type="button" aria-label="Dismiss" (click)="toasts.dismiss(t.id)"><app-icon name="x" [size]="16" /></button>
        </div>
      }
    </div>
  `,
  styles: `
    .stack { position: fixed; right: 20px; bottom: 20px; z-index: 1100; display: flex; flex-direction: column; gap: 10px; max-width: min(380px, calc(100vw - 40px)); }
    .toast { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border-radius: var(--radius); background: var(--surface-2);
      border: 1px solid var(--border-strong); box-shadow: var(--shadow); font-size: .9rem; animation: slide .25s var(--ease); }
    .toast span { flex: 1; }
    .toast.success app-icon { color: var(--success); }
    .toast.error { border-color: rgba(225,29,46,.5); } .toast.error app-icon:first-child { color: #ff6b78; }
    .toast.info app-icon:first-child { color: #60a5fa; }
    button { background: none; border: 0; color: var(--text-dim); cursor: pointer; padding: 2px; }
    @keyframes slide { from { opacity: 0; transform: translateY(10px); } }
  `,
})
export class ToastContainerComponent {
  protected readonly toasts = inject(ToastService);
}
