import { AfterViewInit, Component, ElementRef, OnDestroy, input, output, viewChild } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

/**
 * Accessible modal: role=dialog, labelled title, Escape/scrim close, focus moved into the
 * dialog on open and restored to the opener on close, Tab cycling kept inside.
 */
@Component({
  selector: 'app-dialog',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <div class="scrim" (mousedown)="onScrim($event)" [class.drawer-scrim]="variant() === 'drawer'">
      <section
        #panel
        [class]="variant() === 'drawer' ? 'drawer' : 'dialog' + (wide() ? ' wide' : '')"
        role="dialog"
        aria-modal="true"
        [attr.aria-labelledby]="titleId"
        tabindex="-1"
        (keydown)="onKeydown($event)"
      >
        <header class="panel-head">
          <h2 [id]="titleId">{{ heading() }}</h2>
          <button type="button" class="btn btn-ghost btn-icon btn-sm" aria-label="Close" (click)="closed.emit()" [disabled]="busy()">
            <lucide-icon name="x" [size]="16" [strokeWidth]="1.6" />
          </button>
        </header>
        <div [class]="variant() === 'drawer' ? 'drawer-body' : 'dialog-body'">
          <ng-content />
        </div>
        <ng-content select="[dialog-foot]" />
      </section>
    </div>
  `,
})
export class DialogComponent implements AfterViewInit, OnDestroy {
  private static seq = 0;
  readonly heading = input.required<string>();
  readonly wide = input(false);
  readonly busy = input(false);
  readonly variant = input<'dialog' | 'drawer'>('dialog');
  readonly closed = output<void>();
  readonly titleId = `dlg-title-${++DialogComponent.seq}`;

  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private readonly opener = document.activeElement as HTMLElement | null;

  ngAfterViewInit(): void {
    document.body.style.overflow = 'hidden';
    const first = this.panel().nativeElement.querySelector<HTMLElement>(
      'input:not([disabled]), select:not([disabled]), textarea:not([disabled]), .dialog-body button:not([disabled])'
    );
    (first ?? this.panel().nativeElement).focus();
  }

  ngOnDestroy(): void {
    document.body.style.overflow = '';
    this.opener?.focus?.();
  }

  onScrim(e: MouseEvent): void {
    if (e.target === e.currentTarget && !this.busy()) this.closed.emit();
  }

  onKeydown(e: KeyboardEvent): void {
    if (e.key === 'Escape' && !this.busy()) {
      e.stopPropagation();
      this.closed.emit();
      return;
    }
    if (e.key !== 'Tab') return;
    const focusables = Array.from(
      this.panel().nativeElement.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
}
