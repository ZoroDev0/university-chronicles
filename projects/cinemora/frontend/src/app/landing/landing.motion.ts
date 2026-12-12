import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { TextPlugin } from 'gsap/TextPlugin';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText, TextPlugin);

/**
 * All landing-page choreography: preloader, hero, scroll-driven scenes, smooth scrolling and micro-interactions.
 * Every tween is created inside one gsap.context / matchMedia so a single revert() cleans everything up.
 */
export class LandingMotion {
  private readonly mm = gsap.matchMedia();
  private lenis: Lenis | null = null;
  private readonly cleanups: (() => void)[] = [];
  private readonly tick = (time: number) => this.lenis?.raf(time * 1000);

  constructor(private readonly root: HTMLElement) {}

  static supported(): boolean {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      && typeof IntersectionObserver !== 'undefined';
  }

  async init(): Promise<void> {
    // Split text only after web fonts load, otherwise line breaks are measured with fallback fonts.
    await Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((r) => setTimeout(r, 800))]);

    this.mm.add(
      { motion: '(prefers-reduced-motion: no-preference)', reduce: '(prefers-reduced-motion: reduce)', desktop: '(min-width: 900px)' },
      (ctx) => {
        const { motion, desktop } = ctx.conditions as { motion: boolean; reduce: boolean; desktop: boolean };
        if (!motion) {
          this.q('.preloader').forEach((el) => ((el as HTMLElement).style.display = 'none'));
          this.root.classList.add('is-static');
          return;
        }
        this.smoothScroll();
        this.preloader();
        // Pinned scenes must be created in DOM order so each one accounts for the pin spacing above it.
        this.marquee();
        this.showreel();
        this.manifesto();
        this.top10(desktop);
        this.features(desktop);
        this.aiScene(desktop);
        this.counters();
        this.reveals();
        this.finale();
        this.refreshWhenMediaLoads();
        if (desktop) {
          this.heroPointer();
          this.magnetic();
        }
      },
      this.root,
    );
  }

  scrollTo(selector: string): void {
    const target = this.root.querySelector(selector) as HTMLElement | null;
    if (!target) return;
    if (this.lenis) this.lenis.scrollTo(target, { offset: -40, duration: 1.6 });
    else target.scrollIntoView({ behavior: 'smooth' });
  }

  destroy(): void {
    this.cleanups.forEach((fn) => fn());
    this.mm.revert();
    gsap.ticker.remove(this.tick);
    this.lenis?.destroy();
    this.lenis = null;
  }

  // ---------------------------------------------------------------------------------------------------------

  private q(selector: string): Element[] {
    return Array.from(this.root.querySelectorAll(selector));
  }

  private one<T extends Element = HTMLElement>(selector: string): T | null {
    return this.root.querySelector(selector) as T | null;
  }

  /** Image sizes change layout (e.g. the Top 10 rail width), so re-measure every trigger once they load. */
  private refreshWhenMediaLoads(): void {
    const pending = this.q('img').filter((img) => !(img as HTMLImageElement).complete) as HTMLImageElement[];
    let timer: ReturnType<typeof setTimeout> | null = null;
    const schedule = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => ScrollTrigger.refresh(), 200);
    };
    pending.forEach((img) => {
      img.addEventListener('load', schedule, { once: true });
      img.addEventListener('error', schedule, { once: true });
    });
    window.addEventListener('load', schedule, { once: true });
    this.cleanups.push(() => timer && clearTimeout(timer));
    schedule();
  }

  private smoothScroll(): void {
    this.lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    this.lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(this.tick);
    gsap.ticker.lagSmoothing(0);
  }

  /** Counter + letter reveal, then a split curtain opens onto the hero. */
  private preloader(): void {
    const counter = this.one('.preloader .count');
    const state = { v: 0 };
    this.lenis?.stop();
    const headline = this.one('.hero h1');
    const split = headline ? new SplitText(headline, { type: 'lines,words', mask: 'lines', linesClass: 'line' }) : null;

    gsap.timeline({ defaults: { ease: 'expo.inOut' } })
      .fromTo('.preloader .letter', { y: 0, yPercent: 120 }, { yPercent: 0, stagger: 0.05, duration: 0.9, ease: 'expo.out' })
      .to(state, {
        v: 100, duration: 1.0, ease: 'power2.inOut',
        onUpdate: () => { if (counter) counter.textContent = String(Math.round(state.v)).padStart(3, '0'); },
      }, 0)
      .to('.preloader .bar span', { scaleX: 1, duration: 1.0, ease: 'power2.inOut' }, 0)
      .to('.preloader .letter', { yPercent: -120, stagger: 0.03, duration: 0.6, ease: 'expo.in' }, '+=0.1')
      .to('.preloader .half.top', { yPercent: -100, duration: 1.1 }, '-=0.15')
      .to('.preloader .half.bottom', { yPercent: 100, duration: 1.1 }, '<')
      .set('.preloader', { display: 'none' })
      .from('.letterbox', { scaleY: 0, duration: 1.2, ease: 'expo.out' }, '-=0.9')
      .from('.wall', { scale: 1.35, opacity: 0, duration: 2.2, ease: 'expo.out' }, '-=1.1')
      .from(split ? split.words : [], { yPercent: 110, duration: 1.2, stagger: 0.06, ease: 'expo.out' }, '-=1.8')
      .from('.hero .reveal', { y: 30, opacity: 0, stagger: 0.1, duration: 1, ease: 'power3.out' }, '-=1.0')
      .from('.top', { y: -40, opacity: 0, duration: 1, ease: 'power3.out' }, '<')
      .add(() => this.lenis?.start());

    // Endless poster drift, alternating direction per row.
    this.q('.wall .row').forEach((row, i) => {
      gsap.fromTo(row, { xPercent: i % 2 ? -50 : 0 }, { xPercent: i % 2 ? 0 : -50, duration: 60 + i * 12, ease: 'none', repeat: -1 });
    });

    // Hero sinks and blurs slightly as you scroll away from it.
    gsap.to('.hero-inner', { yPercent: 18, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.wall', { yPercent: -12, scale: 1.08, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  }

  /** Spotlight + 3D parallax that follows the pointer. */
  private heroPointer(): void {
    const hero = this.one('.hero');
    const wall = this.one('.wall-tilt');
    if (!hero || !wall) return;
    const rx = gsap.quickTo(wall, 'rotationX', { duration: 1.2, ease: 'power3.out' });
    const ry = gsap.quickTo(wall, 'rotationY', { duration: 1.2, ease: 'power3.out' });
    const onMove = (e: PointerEvent) => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      hero.style.setProperty('--mx', `${x * 100}%`);
      hero.style.setProperty('--my', `${y * 100}%`);
      ry((x - 0.5) * 10);
      rx(28 - (y - 0.5) * 8);
    };
    hero.addEventListener('pointermove', onMove);
    this.cleanups.push(() => hero.removeEventListener('pointermove', onMove));
  }

  /** Buttons that lean toward the cursor. */
  private magnetic(): void {
    this.q('.magnetic').forEach((el) => {
      const node = el as HTMLElement;
      const x = gsap.quickTo(node, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
      const y = gsap.quickTo(node, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
      const move = (e: PointerEvent) => {
        const r = node.getBoundingClientRect();
        x((e.clientX - (r.left + r.width / 2)) * 0.35);
        y((e.clientY - (r.top + r.height / 2)) * 0.35);
      };
      const leave = () => { x(0); y(0); };
      node.addEventListener('pointermove', move);
      node.addEventListener('pointerleave', leave);
      this.cleanups.push(() => { node.removeEventListener('pointermove', move); node.removeEventListener('pointerleave', leave); });
    });
  }

  /** Giant genre marquee that skews with scroll velocity. */
  private marquee(): void {
    const tracks = this.q('.marquee .track');
    tracks.forEach((t, i) => gsap.fromTo(t, { xPercent: i % 2 ? -50 : 0 }, { xPercent: i % 2 ? 0 : -50, duration: 28, ease: 'none', repeat: -1 }));
    const skew = gsap.quickTo(tracks, 'skewX', { duration: 0.5, ease: 'power3.out' });
    ScrollTrigger.create({
      trigger: '.marquee',
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: (self) => {
        skew(gsap.utils.clamp(-12, 12, self.getVelocity() / -250));
      },
    });
  }

  /** Video card expands from a rounded frame to full-bleed while pinned. */
  private showreel(): void {
    const video = this.one<HTMLVideoElement>('.showreel video');
    gsap.timeline({
      scrollTrigger: {
        trigger: '.showreel',
        start: 'top top',
        end: '+=120%',
        pin: true,
        scrub: 1,
        onEnter: () => void video?.play().catch(() => undefined),
        onEnterBack: () => void video?.play().catch(() => undefined),
        onLeave: () => video?.pause(),
        onLeaveBack: () => video?.pause(),
      },
    })
      .fromTo('.showreel .frame', { clipPath: 'inset(18% 22% 18% 22% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none' })
      .fromTo('.showreel video', { scale: 1.3 }, { scale: 1, ease: 'none' }, 0)
      .fromTo('.showreel .caption .w', { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: 0.05, ease: 'power2.out' }, 0.45)
      .to('.showreel .side', { opacity: 0, ease: 'none' }, 0);
  }

  /** Words brighten one by one as the paragraph scrolls through the viewport. */
  private manifesto(): void {
    const p = this.one('.manifesto p');
    if (!p) return;
    const split = new SplitText(p, { type: 'words' });
    gsap.fromTo(split.words, { opacity: 0.12 }, {
      opacity: 1, stagger: 0.1, ease: 'none',
      scrollTrigger: { trigger: '.manifesto', start: 'top 70%', end: 'bottom 55%', scrub: true },
    });
  }

  /** Cards stick and stack; earlier cards recede as the next one arrives. */
  private features(desktop: boolean): void {
    const cards = this.q('.stack .card');
    cards.forEach((card, i) => {
      gsap.from(card.querySelector('.card-inner'), {
        y: 80, opacity: 0, duration: 1, ease: 'power3.out',
        scrollTrigger: { trigger: card, start: 'top 85%', toggleActions: 'play none none reverse' },
      });
      const next = cards[i + 1];
      if (!next || !desktop) return;
      gsap.to(card.querySelector('.card-inner'), {
        scale: 0.9 - (cards.length - i) * 0.01, filter: 'brightness(0.45)', ease: 'none',
        scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 25%', scrub: true },
      });
    });
  }

  /** Pinned demo: the question types itself, then the grounded answer and posters animate in. */
  private aiScene(desktop: boolean): void {
    const prompt = this.one('.ai .typed');
    const full = prompt?.getAttribute('data-text') ?? '';
    if (prompt) prompt.textContent = '';
    const tl = gsap.timeline({
      scrollTrigger: desktop
        ? { trigger: '.ai', start: 'top top', end: '+=140%', pin: true, scrub: 1 }
        : { trigger: '.ai', start: 'top 60%', toggleActions: 'play none none none' },
    });
    tl.from('.ai .copy > *', { y: 40, opacity: 0, stagger: 0.1, duration: 0.6 })
      .from('.ai .window', { y: 80, rotationX: 18, opacity: 0, duration: 0.8, ease: 'power3.out' }, 0)
      .to(prompt, { text: { value: full }, duration: 1.4, ease: 'none' })
      .from('.ai .thinking', { opacity: 0, scale: 0.8, duration: 0.3 })
      .to('.ai .thinking', { opacity: 0, duration: 0.3 }, '+=0.3')
      .from('.ai .answer .line', { y: 16, opacity: 0, stagger: 0.25, duration: 0.5 })
      .from('.ai .pick', { rotationY: -90, opacity: 0, transformOrigin: 'left center', stagger: 0.2, duration: 0.6, ease: 'back.out(1.4)' })
      .from('.ai .grounded', { opacity: 0, y: 10, duration: 0.4 });
  }

  /** Pinned horizontal gallery of the Top 10. */
  private top10(desktop: boolean): void {
    const track = this.one('.top10 .rail');
    if (!track) return;
    if (!desktop) {
      gsap.from('.top10 .slide', { y: 60, opacity: 0, stagger: 0.08, duration: 0.8, scrollTrigger: { trigger: '.top10', start: 'top 75%' } });
      return;
    }
    const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
    const scroll = gsap.to(track, {
      x: () => -distance(), ease: 'none',
      scrollTrigger: { trigger: '.top10', start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: 1, invalidateOnRefresh: true },
    });
    this.q('.top10 .slide:not(.end)').forEach((slide) => {
      gsap.fromTo(slide.querySelector('img'), { scale: 1.25 }, {
        scale: 1, ease: 'none',
        scrollTrigger: { trigger: slide, containerAnimation: scroll, start: 'left right', end: 'right left', scrub: true },
      });
      gsap.from(slide.querySelector('.rank'), {
        yPercent: 60, opacity: 0, ease: 'power3.out',
        scrollTrigger: { trigger: slide, containerAnimation: scroll, start: 'left 85%', end: 'left 40%', scrub: true },
      });
    });
    gsap.to('.top10 .progress span', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.top10', start: 'top top', end: () => `+=${distance()}`, scrub: true } });
  }

  private counters(): void {
    this.q('.stats [data-count]').forEach((el) => {
      const target = Number(el.getAttribute('data-count')) || 0;
      const state = { v: 0 };
      gsap.to(state, {
        v: target, duration: 2, ease: 'power3.out',
        onUpdate: () => (el.textContent = String(Math.round(state.v))),
        scrollTrigger: { trigger: el, start: 'top 85%', once: true },
      });
    });
  }

  /** Generic heading / block reveals. */
  private reveals(): void {
    this.q('[data-split]').forEach((el) => {
      const split = new SplitText(el, { type: 'lines,words', mask: 'lines' });
      gsap.from(split.words, {
        yPercent: 110, duration: 1.1, stagger: 0.04, ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 85%' },
      });
    });
    this.q('[data-fade]').forEach((el) => {
      gsap.from(el, { y: 50, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
    });
  }

  private finale(): void {
    const word = this.one('.wordmark');
    if (word) {
      const split = new SplitText(word, { type: 'chars', charsClass: 'wm-char' });
      gsap.from(split.chars, {
        yPercent: 100, rotate: 8, opacity: 0, stagger: 0.04, duration: 1.2, ease: 'expo.out',
        scrollTrigger: { trigger: word, start: 'top 95%' },
      });
    }
    gsap.fromTo('.finale .glow', { scale: 0.6, opacity: 0 }, { scale: 1.2, opacity: 1, ease: 'none', scrollTrigger: { trigger: '.finale', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  }
}
