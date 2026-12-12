import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { MovieSummary } from '../core/models';
import { SeriesService } from '../core/services/catalog.services';
import { MovieService } from '../core/services/movie.service';
import { IconComponent } from '../shared/icon.component';
import type { LandingMotion } from './landing.motion';

export interface Faq {
  q: string;
  a: string;
}

/** Sintel trailer, © Blender Foundation (CC BY 3.0): open-licensed showreel footage. */
const SHOWREEL = 'https://download.blender.org/durian/trailer/sintel_trailer-720p.mp4';

/**
 * Public, motion-rich marketing page for signed-out visitors. Layout and data live here; all GSAP / Lenis
 * choreography lives in {@link LandingMotion} so the page still works (statically) without animation.
 */
@Component({
  selector: 'app-landing-page',
  imports: [FormsModule, RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './landing.page.html',
  styleUrl: './landing.page.scss',
})
export class LandingPage {
  private readonly router = inject(Router);
  private readonly movies = inject(MovieService);
  private readonly series = inject(SeriesService);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly injector = inject(Injector);

  protected readonly showreel = SHOWREEL;
  /** Shown until the first video frame arrives, so the showreel never flashes black. */
  protected readonly showreelPoster = computed(() => this.sized(this.trending().find((m) => m.backdropUrl)?.backdropUrl));

  /** TMDB serves several widths; w780 is sharp at landing-page sizes and half the bytes of w1280. */
  protected sized(url: string | null | undefined, width = 'w780'): string | null {
    return url ? url.replace(/\/t\/p\/w\d+\//, `/t/p/${width}/`) : null;
  }
  protected readonly loaded = signal(false);
  protected readonly posters = signal<string[]>([]);
  protected readonly trending = signal<MovieSummary[]>([]);
  private readonly catalogue = signal<MovieSummary[]>([]);
  protected readonly stats = signal({ movies: 0, series: 0, genres: 0 });
  protected readonly openFaq = signal<number | null>(null);
  protected readonly emailError = signal(false);
  protected email = '';

  /** Three drifting rows for the hero wall (each row is rendered twice for a seamless loop). */
  protected readonly rows = computed(() => {
    const p = this.posters();
    if (!p.length) return [] as string[][];
    const fill = (offset: number) => Array.from({ length: 12 }, (_, i) => p[(i * 3 + offset) % p.length]);
    return [fill(0), fill(1), fill(2)];
  });

  protected readonly preloaderLetters = 'CINEMORA'.split('');
  protected readonly genres = ['Action', 'Sci-Fi', 'Drama', 'Thriller', 'Animation', 'Romance', 'Crime', 'Fantasy'];

  protected readonly manifesto =
    'Great stories deserve more than an endless grid. CINEMORA pairs a hand-picked catalogue with an AI that ' +
    'actually understands what you feel like watching, and remembers the exact second you pressed pause.';

  protected readonly features = [
    { no: '01', icon: 'sparkles', title: 'An AI that knows the catalogue', text: 'Describe a mood, a theme or a film you loved. Our RAG-powered assistant recommends only titles you can watch here, and explains why.' },
    { no: '02', icon: 'history', title: 'Pick up exactly where you left off', text: 'Progress saves as you watch. Continue Watching returns you to the very second you paused, on any screen.' },
    { no: '03', icon: 'layers', title: 'Adaptive streaming', text: 'HLS adaptive bitrate keeps playback smooth on any connection, with automatic fallback when a source fails.' },
    { no: '04', icon: 'shield', title: 'Made for the whole family', text: 'Kids and Teen maturity levels are enforced by the server, so restricted titles can’t be played or recommended.' },
  ];

  protected readonly aiPrompt = 'Recommend an action movie under two hours';
  protected readonly aiPicks = computed(() => {
    const wanted = ['John Wick', 'Kill Bill: Vol. 1', 'Mad Max: Fury Road'];
    const byTitle = new Map([...this.catalogue(), ...this.trending()].map((m) => [m.title, m]));
    return wanted.map((t) => byTitle.get(t)).filter((m): m is MovieSummary => !!m);
  });

  protected readonly faqs: Faq[] = [
    { q: 'What is CINEMORA?', a: 'CINEMORA is a movie streaming and discovery platform with a cinematic catalogue, adaptive HLS playback, personal lists and an AI movie assistant. It was built as an academic project.' },
    { q: 'How much does it cost?', a: 'Nothing. Create a free account to browse the full catalogue, save titles and talk to the AI assistant.' },
    { q: 'What can I watch?', a: 'Dozens of acclaimed films and series across action, sci-fi, drama, animation and more. Playback uses open-licensed demo streams (Blender Foundation films) in place of the commercial titles.' },
    { q: 'How does the AI assistant work?', a: 'It uses retrieval-augmented generation. Your question is matched against the semantic profile of every movie in the catalogue, and a language model answers using only those results. If nothing fits, it says so instead of inventing a title.' },
    { q: 'Is it good for kids?', a: 'Yes. Set your profile to Kids and only G and PG titles can be played or recommended. The restriction is enforced on the server, not just hidden in the app.' },
  ];

  private motion: LandingMotion | null = null;
  private destroyed = false;

  constructor() {
    const empty = { content: [] as MovieSummary[], totalElements: 0 };
    forkJoin({
      catalogue: this.movies.list({ size: 36, sort: 'popularity,desc' }).pipe(catchError(() => of(empty))),
      trending: this.movies.trending(10).pipe(catchError(() => of([] as MovieSummary[]))),
      genres: this.movies.genres().pipe(map((g) => g.length), catchError(() => of(0))),
      series: this.series.list().pipe(map((s) => s.length), catchError(() => of(0))),
    }).subscribe(({ catalogue, trending, genres, series }) => {
      // The wall shows posters at ~200px wide, so request TMDB's 342px rendition instead of 500px.
      this.posters.set(catalogue.content.map((m) => this.sized(m.posterUrl, 'w342')).filter((u): u is string => !!u));
      this.trending.set(trending);
      this.catalogue.set(catalogue.content);
      this.stats.set({ movies: catalogue.totalElements, series, genres });
      this.loaded.set(true);
      // Start the choreography once the data-driven DOM (poster rows, Top 10) has rendered.
      afterNextRender(() => void this.startMotion(), { injector: this.injector });
    });

    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.motion?.destroy();
    });
  }

  private async startMotion(): Promise<void> {
    const canAnimate = typeof window.matchMedia === 'function' && typeof IntersectionObserver !== 'undefined';
    if (!canAnimate) {
      this.host.nativeElement.classList.add('is-static'); // tests / very old browsers: static page
      return;
    }
    try {
      // GSAP + Lenis are loaded on demand so they never weigh down the rest of the app.
      const { LandingMotion: Motion } = await import('./landing.motion');
      if (this.destroyed) return;
      this.motion = new Motion(this.host.nativeElement);
      await this.motion.init();
    } catch (e) {
      console.error('Landing animation failed; showing the static page', e);
      this.host.nativeElement.classList.add('is-static');
    }
  }

  protected getStarted(): void {
    const email = this.email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.emailError.set(true);
      return;
    }
    this.emailError.set(false);
    void this.router.navigate(['/register'], { queryParams: { email } });
  }

  protected toggleFaq(i: number): void {
    this.openFaq.set(this.openFaq() === i ? null : i);
  }

  protected scrollTo(selector: string): void {
    if (this.motion) {
      this.motion.scrollTo(selector);
    } else {
      this.host.nativeElement.querySelector(selector)?.scrollIntoView({ behavior: 'smooth' });
    }
  }
}
