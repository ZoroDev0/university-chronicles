import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from './core/auth/auth.service';
import { WatchlistService } from './core/services/watchlist.service';
import { FooterComponent } from './shared/footer.component';
import { NavbarComponent } from './shared/navbar.component';
import { ConfirmDialogComponent, ToastContainerComponent } from './shared/overlays.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavbarComponent, FooterComponent, ConfirmDialogComponent, ToastContainerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (chrome() && auth.isAuthenticated()) { <app-navbar /> }
    <main>
      <router-outlet />
    </main>
    @if (chrome() && auth.isAuthenticated()) { <app-footer /> }
    <app-confirm-dialog />
    <app-toasts />
  `,
})
export class App {
  protected readonly auth = inject(AuthService);
  private readonly watchlist = inject(WatchlistService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /** Routes can opt out of the navbar/footer with `data: { chrome: false }` (player, login). */
  protected readonly chrome = signal(true);

  constructor() {
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => {
        let r = this.route.snapshot;
        while (r.firstChild) r = r.firstChild;
        this.chrome.set(r.data['chrome'] !== false);
      });

    // Load My List ids whenever a user signs in; clear them on sign-out.
    effect(() => {
      if (this.auth.isAuthenticated()) this.watchlist.load(true);
      else this.watchlist.reset();
    });
  }
}
