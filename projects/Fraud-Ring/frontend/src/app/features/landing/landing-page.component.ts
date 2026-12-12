import { AfterViewInit, Component, ElementRef, HostListener, NgZone, OnDestroy, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { WorkspaceStateService } from '../../core/services/workspace-state.service';
// Type-only import: the canvas class is referenced solely from the @defer block (via `imports`),
// so Cytoscape stays out of the landing chunk until the showcase scrolls into view.
import type { CytoscapeGraphComponent, GraphVisualEdge, GraphVisualNode } from '../../shared/components/cytoscape-graph.component';
import { CytoscapeGraphComponent as DeferredGraphCanvas } from '../../shared/components/cytoscape-graph.component';
import { AlgorithmVisualizerStripComponent } from './algorithm-visualizer-strip.component';
import { HeroGraphComponent } from './hero-graph.component';

type GsapContext = { revert(): void };

@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [RouterLink, LucideAngularModule, HeroGraphComponent, AlgorithmVisualizerStripComponent, DeferredGraphCanvas],
  templateUrl: './landing-page.component.html',
  styleUrl: './landing-page.component.scss',
})
export class LandingPageComponent implements AfterViewInit, OnDestroy {
  readonly state = inject(WorkspaceStateService);
  private readonly zone = inject(NgZone);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly showcase = viewChild<CytoscapeGraphComponent>('showcaseCanvas');

  readonly year = new Date().getFullYear();
  readonly menuOpen = signal(false);
  readonly scrolled = signal(false);
  /** Id of the section currently in view, for the nav indicator. */
  readonly activeSection = signal<string | null>(null);
  readonly footWord = 'FRAUD/RING'.split('');

  readonly navLinks = [
    { href: '#method', label: 'Method' },
    { href: '#algorithms', label: 'Algorithms' },
    { href: '#benchmarks', label: 'Benchmarks' },
    { href: '#data', label: 'Data' },
    { href: '#limits', label: 'Limits' },
  ];

  readonly steps = [
    { title: 'Ingest', body: 'Stream CSV, TSV, JSON or JSONL edge lists into staging. Every file is checksummed, every rejected row is kept with its reason.' },
    { title: 'Project', body: 'Directed relationships are preserved as recorded, then projected to an undirected view so that connectivity has one unambiguous meaning.' },
    { title: 'Partition', body: 'DFS, BFS or union–find assigns every vertex to exactly one weakly connected component. Isolated vertices remain singletons.' },
    { title: 'Verify', body: 'The partition is checked independently: no edge crosses components, every component is internally reachable, algorithms agree.' },
  ];

  readonly algorithms = [
    { key: 'DFS', name: 'Depth-first search', time: 'O(V + E)', space: 'O(V)', structure: 'Explicit stack', note: 'Follows one path as deep as it goes before backtracking. Iterative, so deep chains cannot overflow the call stack.' },
    { key: 'BFS', name: 'Breadth-first search', time: 'O(V + E)', space: 'O(V)', structure: 'FIFO queue', note: 'Expands outward hop by hop. Also used for bounded neighbourhood queries in the explorer.' },
    { key: 'DSU', name: 'Disjoint-set union', time: 'O((V + E)·α(V))', space: 'O(V)', structure: 'parent[] + size[]', note: 'Merges endpoints edge by edge with path compression and union by size. Handles edge insertions incrementally.' },
  ];

  readonly capabilities = [
    { k: '1,500', count: 1500, unit: 'vertices', text: 'Hard cap on any single explorer view, enforced by the server; views say when they are truncated.' },
    { k: '1–3', unit: 'hops', text: 'Neighbourhood expansion from any vertex, merged into the current view without duplicates.' },
    { k: '#1–8', unit: 'ranks', text: 'The largest components keep fixed, colour-blind-checked hues; smaller ones fold to neutral.' },
    { k: 'ID', unit: 'search', text: 'Find any vertex by its external identifier and open its neighbourhood directly.' },
  ];

  readonly formats = ['CSV', 'CSV.GZ', 'TSV', 'JSON', 'JSONL'];

  readonly limits = [
    { t: 'Connectivity is not guilt.', b: 'Two accounts in the same component share a path of recorded relationships. That is a structural fact, not evidence of fraud, collusion or intent.' },
    { t: 'The graph is only as good as its records.', b: 'Missing, duplicated or mislabelled relationships change components. Quality scores describe data hygiene, never the people in it.' },
    { t: 'Direction is set aside on purpose.', b: 'Weak connectivity ignores edge direction. Flow-sensitive questions — who paid whom first — need different methods.' },
    { t: 'Synthetic is synthetic.', b: 'Generated graphs carry no real-world labels. They exist to test algorithms reproducibly, not to model any population.' },
    { t: 'Timings belong to a machine.', b: 'Benchmarks are tied to the recorded JVM, hardware and dataset. Compare runs only when those match.' },
  ];

  // Illustrative showcase graph (clearly labelled as such in the template).
  readonly showcaseNodes: GraphVisualNode[] = [
    { id: 'ACC_01', label: 'ACC_01', degree: 4, componentRank: 1 },
    { id: 'ACC_02', label: 'ACC_02', degree: 3, componentRank: 1 },
    { id: 'ACC_03', label: 'ACC_03', degree: 3, componentRank: 1 },
    { id: 'ACC_04', label: 'ACC_04', degree: 2, componentRank: 1 },
    { id: 'ACC_05', label: 'ACC_05', degree: 2, componentRank: 1 },
    { id: 'ACC_06', label: 'ACC_06', degree: 2, componentRank: 1 },
    { id: 'TRD_07', label: 'TRD_07', degree: 3, componentRank: 2 },
    { id: 'TRD_08', label: 'TRD_08', degree: 2, componentRank: 2 },
    { id: 'TRD_09', label: 'TRD_09', degree: 2, componentRank: 2 },
    { id: 'TRD_10', label: 'TRD_10', degree: 1, componentRank: 2 },
    { id: 'ISO_11', label: 'ISO_11', degree: 0, componentRank: 3, isolated: true },
    { id: 'ISO_12', label: 'ISO_12', degree: 0, componentRank: 4, isolated: true },
  ];
  readonly showcaseEdges: GraphVisualEdge[] = [
    { id: 'e1', source: 'ACC_01', target: 'ACC_02', relationshipType: 'TRANSFER' },
    { id: 'e2', source: 'ACC_01', target: 'ACC_03', relationshipType: 'SHARED_DEVICE' },
    { id: 'e3', source: 'ACC_01', target: 'ACC_04', relationshipType: 'TRANSFER' },
    { id: 'e4', source: 'ACC_01', target: 'ACC_06', relationshipType: 'SHARED_INSTRUMENT' },
    { id: 'e5', source: 'ACC_02', target: 'ACC_03', relationshipType: 'TRANSFER' },
    { id: 'e6', source: 'ACC_02', target: 'ACC_05', relationshipType: 'TRANSFER' },
    { id: 'e7', source: 'ACC_03', target: 'ACC_05', relationshipType: 'SHARED_DEVICE' },
    { id: 'e8', source: 'ACC_04', target: 'ACC_06', relationshipType: 'TRANSFER' },
    { id: 'e9', source: 'TRD_07', target: 'TRD_08', relationshipType: 'TRUST_RATING', edgeSign: 1 },
    { id: 'e10', source: 'TRD_07', target: 'TRD_09', relationshipType: 'DISTRUST_RATING', edgeSign: -1 },
    { id: 'e11', source: 'TRD_08', target: 'TRD_09', relationshipType: 'TRUST_RATING', edgeSign: 1 },
    { id: 'e12', source: 'TRD_07', target: 'TRD_10', relationshipType: 'TRUST_RATING', edgeSign: 1 },
  ];
  readonly selectedNode = signal<GraphVisualNode | null>(null);
  readonly selectedEdge = signal<GraphVisualEdge | null>(null);

  private gsapCtx: GsapContext | null = null;
  private destroyed = false;

  @HostListener('window:scroll')
  onScroll(): void {
    const s = window.scrollY > 24;
    if (s !== this.scrolled()) this.scrolled.set(s);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.menuOpen.set(false);
  }

  ngAfterViewInit(): void {
    if (this.state.reducedMotion()) return;
    this.zone.runOutsideAngular(() => {
      Promise.all([import('gsap'), import('gsap/ScrollTrigger')])
        .then(([{ gsap }, { ScrollTrigger }]) => {
          if (this.destroyed) return;
          gsap.registerPlugin(ScrollTrigger);
          const root = this.host.nativeElement as HTMLElement;
          this.gsapCtx = gsap.context(() => this.buildMotion(gsap, ScrollTrigger, root), root);
        })
        .catch(() => {
          /* motion is progressive enhancement; content is fully visible without it */
        });
    });
  }

  /**
   * Scroll choreography. Everything animates transform / opacity / clip-path only, nothing
   * pins or hijacks scrolling, and none of it runs under reduced motion (checked above).
   */
  private buildMotion(gsap: typeof import('gsap').gsap, ScrollTrigger: typeof import('gsap/ScrollTrigger').ScrollTrigger, root: HTMLElement): void {
    const q = <T extends Element = HTMLElement>(sel: string, scope: ParentNode = root) => Array.from(scope.querySelectorAll<T & Element>(sel)) as unknown as T[];
    const ease = 'expo.out';

    // Masked word reveals: each word sits in an overflow-hidden wrapper and rises into view.
    q('[data-split]').forEach((el) => splitWords(el));

    // Scroll progress line.
    const bar = root.querySelector('[data-progress]');
    if (bar) gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.3 } });

    // Hero intro: words rise, copy follows, the graph opens from its centre.
    const intro = gsap.timeline({ defaults: { ease } });
    intro
      .from(q('.hero [data-split] .w > span'), { yPercent: 110, duration: 1.3, stagger: 0.07 })
      .from(q('.hero .lede, .hero .cta-row, .hero .hero-facts'), { y: 24, opacity: 0, duration: 1.1, stagger: 0.1 }, '-=0.95')
      .fromTo(q('[data-hero-visual]'), { clipPath: 'circle(0% at 50% 50%)', opacity: 0 }, { clipPath: 'circle(150% at 50% 50%)', opacity: 1, duration: 1.6, ease: 'power3.inOut', clearProps: 'clipPath' }, 0.15);

    // Hero leaves: copy drifts up faster than the graph, both soften (scrubbed parallax).
    const hero = root.querySelector('.hero');
    if (hero) {
      gsap.to(q('.hero-copy'), { yPercent: -18, opacity: 0.15, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to(q('[data-hero-visual]'), { yPercent: -8, scale: 0.94, opacity: 0.3, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    }

    // Section transitions: each section rises in as it arrives and recedes as the next takes over.
    q('[data-section]').forEach((section) => {
      const inner = section.querySelector('.wrap');
      if (!inner) return;
      gsap.fromTo(inner, { y: 70, opacity: 0.45 }, { y: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: section, start: 'top bottom', end: 'top 55%', scrub: 0.6 } });
      gsap.to(inner, { y: -40, opacity: 0.6, scale: 0.985, ease: 'none', scrollTrigger: { trigger: section, start: 'bottom 30%', end: 'bottom top', scrub: 0.6 } });

      const words = q('[data-split] .w > span', section);
      if (words.length) gsap.from(words, { yPercent: 110, duration: 1.1, stagger: 0.05, ease, scrollTrigger: { trigger: section, start: 'top 72%', once: true } });

      ScrollTrigger.create({
        trigger: section,
        start: 'top 50%',
        end: 'bottom 50%',
        onToggle: (self) => {
          if (self.isActive) this.zone.run(() => this.activeSection.set(section.id || null));
        },
      });
    });

    // Leaving the last section back into the hero clears the indicator.
    if (hero) ScrollTrigger.create({ trigger: hero, start: 'top top', end: 'bottom 50%', onEnter: () => this.zone.run(() => this.activeSection.set(null)), onEnterBack: () => this.zone.run(() => this.activeSection.set(null)) });

    q('[data-reveal]').forEach((el) => {
      gsap.from(el, { y: 36, opacity: 0, duration: 1.1, ease, scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
    });

    // Figures open with a wipe from the left edge.
    q('[data-clip]').forEach((el) => {
      gsap.fromTo(el, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'power4.inOut', clearProps: 'clipPath', scrollTrigger: { trigger: el, start: 'top 80%', once: true } });
    });

    // Rules draw across.
    q('[data-rule]').forEach((el) => {
      gsap.from(el, { scaleX: 0, transformOrigin: 'left center', duration: 1.4, ease: 'power3.inOut', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });

    // List items cascade in, per list.
    const lists = new Set(q('[data-item]').map((el) => el.parentElement).filter((p): p is HTMLElement => !!p));
    lists.forEach((list) => {
      gsap.from(q(':scope > [data-item]', list), { y: 40, opacity: 0, duration: 1, stagger: 0.09, ease, scrollTrigger: { trigger: list, start: 'top 82%', once: true } });
    });

    // Real numbers count up to their value.
    q('[data-count]').forEach((el) => {
      const target = Number(el.dataset['count']);
      if (!Number.isFinite(target)) return;
      const counter = { v: 0 };
      gsap.to(counter, {
        v: target,
        duration: 1.6,
        ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 85%', once: true },
        onUpdate: () => (el.textContent = Math.round(counter.v).toLocaleString('en-US')),
      });
    });

    // Final call to action: the statement scales up as it arrives.
    const fin = root.querySelector('[data-final]');
    if (fin) gsap.fromTo(fin, { scale: 0.9, opacity: 0.3 }, { scale: 1, opacity: 1, ease: 'none', scrollTrigger: { trigger: fin, start: 'top bottom', end: 'center 60%', scrub: 0.6 } });

    // Footer wordmark: letters rise one after another.
    const letters = q('[data-footword] .fl');
    if (letters.length) gsap.from(letters, { yPercent: 100, opacity: 0, duration: 1.2, stagger: 0.05, ease, scrollTrigger: { trigger: letters[0].parentElement, start: 'top 95%', once: true } });

    ScrollTrigger.refresh();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.gsapCtx?.revert();
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  onShowcaseNode(n: GraphVisualNode | null): void {
    this.selectedEdge.set(null);
    this.selectedNode.set(n);
  }

  onShowcaseEdge(e: GraphVisualEdge | null): void {
    this.selectedNode.set(null);
    this.selectedEdge.set(e);
  }

  componentOf(n: GraphVisualNode): GraphVisualNode[] {
    return this.showcaseNodes.filter((x) => x.componentRank === n.componentRank);
  }

  focus(id: string): void {
    const n = this.showcaseNodes.find((x) => x.id === id) ?? null;
    if (this.showcase()?.focusNode(id)) this.onShowcaseNode(n);
  }
}

/** Wraps each word of `el` in a masked span pair so it can rise into view. Text stays readable. */
function splitWords(el: HTMLElement): void {
  if (el.dataset['splitDone']) return;
  const text = el.textContent ?? '';
  el.setAttribute('aria-label', text.trim());
  el.textContent = '';
  text
    .trim()
    .split(/\s+/)
    .forEach((word, i, all) => {
      const outer = document.createElement('span');
      outer.className = 'w';
      outer.setAttribute('aria-hidden', 'true');
      const inner = document.createElement('span');
      inner.textContent = word;
      outer.appendChild(inner);
      el.appendChild(outer);
      if (i < all.length - 1) el.appendChild(document.createTextNode(' '));
    });
  el.dataset['splitDone'] = '1';
}
