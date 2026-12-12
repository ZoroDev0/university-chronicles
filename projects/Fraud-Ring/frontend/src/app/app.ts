import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  RouteConfigLoadEnd,
  RouteConfigLoadStart,
  Router,
  RouterOutlet,
} from '@angular/router';
import { BootLoaderService } from './core/services/boot-loader.service';
import { ToastContainerComponent } from './shared/components/toast-container.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastContainerComponent],
  template: `
    <div class="route-progress" [class.on]="navigating()" role="progressbar" aria-label="Loading view" [attr.aria-hidden]="!navigating()">
      <i></i>
    </div>
    @if (chunkError()) {
      <div class="chunk-error" role="alert">
        <span>This view failed to load ({{ chunkError() }}).</span>
        <button type="button" class="btn btn-sm" (click)="reload()">Reload application</button>
      </div>
    }
    <router-outlet />
    <app-toast-container />
  `,
  styles: `
    .route-progress {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      height: 2px;
      z-index: 200;
      overflow: hidden;
      opacity: 0;
      transition: opacity 200ms;
      pointer-events: none;
      &.on {
        opacity: 1;
        transition-delay: 120ms;
      }
      i {
        position: absolute;
        inset: 0 auto 0 0;
        width: 30%;
        background: var(--accent);
        animation: rp 1.1s var(--ease-in-out) infinite;
      }
    }
    @keyframes rp {
      from { transform: translateX(-100%); }
      to { transform: translateX(340%); }
    }
    .chunk-error {
      position: fixed;
      top: 12px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 210;
      display: flex;
      gap: 12px;
      align-items: center;
      padding: 8px 12px;
      background: var(--surface-2);
      border: 1px solid var(--bad);
      border-radius: var(--r-2);
      font-size: var(--fs-sm);
      max-width: calc(100vw - 24px);
    }
  `,
})
export class App {
  private readonly router = inject(Router);
  private readonly boot = inject(BootLoaderService);
  readonly navigating = signal(false);
  readonly chunkError = signal<string | null>(null);

  constructor() {
    this.boot.stage('Loading workspace');
    this.router.events.pipe(takeUntilDestroyed(inject(DestroyRef))).subscribe((e) => {
      if (e instanceof NavigationStart || e instanceof RouteConfigLoadStart) this.navigating.set(true);
      if (e instanceof RouteConfigLoadEnd) this.chunkError.set(null);
      if (e instanceof NavigationEnd || e instanceof NavigationCancel || e instanceof NavigationError) {
        this.navigating.set(false);
      }
      if (e instanceof NavigationError) {
        // Lazy chunk failed (offline, stale deploy). Never leave the boot screen up.
        this.chunkError.set(e.error instanceof Error ? e.error.message.slice(0, 80) : 'network error');
        this.boot.dismiss();
      }
      if (e instanceof NavigationEnd && !e.urlAfterRedirects.startsWith('/app')) {
        // Public pages need no backend; the workstation shell dismisses after its own checks.
        this.boot.dismiss();
      }
    });
  }

  reload(): void {
    location.reload();
  }
}
