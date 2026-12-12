import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, filter } from 'rxjs';
import { AuthService } from '../core/auth/auth.service';
import { WatchlistService } from '../core/services/watchlist.service';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss',
})
export class NavbarComponent {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly watchlist = inject(WatchlistService);
  private readonly host = inject(ElementRef<HTMLElement>);

  protected readonly scrolled = signal(false);
  protected readonly menuOpen = signal(false);
  protected readonly mobileOpen = signal(false);
  protected readonly searchOpen = signal(false);
  protected readonly query = signal('');
  protected readonly initial = computed(() => (this.auth.user()?.displayName ?? '?').charAt(0).toUpperCase());
  protected readonly listCount = this.watchlist.count;

  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
  private readonly search$ = new Subject<string>();

  protected readonly links = [
    { path: '/', label: 'Home', exact: true },
    { path: '/movies', label: 'Movies', exact: false },
    { path: '/series', label: 'Series', exact: false },
    { path: '/my-list', label: 'My List', exact: false },
    { path: '/assistant', label: 'AI Assistant', exact: false },
  ];

  constructor() {
    const destroyRef = inject(DestroyRef);
    this.search$
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed(destroyRef))
      .subscribe((q) => {
        const trimmed = q.trim();
        if (trimmed.length >= 2) {
          void this.router.navigate(['/search'], { queryParams: { q: trimmed } });
        }
      });

    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed(destroyRef))
      .subscribe((e) => {
        this.menuOpen.set(false);
        this.mobileOpen.set(false);
        const url = (e as NavigationEnd).urlAfterRedirects;
        if (url.startsWith('/search')) {
          const q = this.router.parseUrl(url).queryParams['q'] ?? '';
          this.query.set(q);
          this.searchOpen.set(true);
        } else if (!this.query()) {
          this.searchOpen.set(false);
        }
      });
  }

  @HostListener('window:scroll')
  onScroll(): void {
    this.scrolled.set(window.scrollY > 24);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target as Node)) {
      this.menuOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.menuOpen.set(false);
    this.mobileOpen.set(false);
  }

  protected openSearch(): void {
    this.searchOpen.set(true);
    setTimeout(() => this.searchInput()?.nativeElement.focus());
  }

  protected onSearchInput(value: string): void {
    this.query.set(value);
    this.search$.next(value);
  }

  protected submitSearch(): void {
    const q = this.query().trim();
    if (q) void this.router.navigate(['/search'], { queryParams: { q } });
  }

  protected clearSearch(): void {
    this.query.set('');
    this.search$.next('');
    this.searchOpen.set(false);
    if (this.router.url.startsWith('/search')) void this.router.navigate(['/']);
  }

  protected onSearchBlur(): void {
    if (!this.query()) this.searchOpen.set(false);
  }

  protected logout(): void {
    this.watchlist.reset();
    this.auth.logout();
  }
}
