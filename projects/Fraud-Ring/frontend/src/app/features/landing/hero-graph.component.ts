import { AfterViewInit, Component, ElementRef, NgZone, OnDestroy, inject, viewChild } from '@angular/core';
import { WorkspaceStateService } from '../../core/services/workspace-state.service';
import { buildHeroGraph } from './hero-graph';

type GsapTimeline = { kill(): void; pause(): void; resume(): void };

/**
 * Hero drawing: a seeded graph whose components are discovered by breadth-first search,
 * one component at a time. Counts in the caption are computed from the drawn graph.
 * GSAP is imported on demand; under reduced motion the final state is drawn statically.
 */
@Component({
  selector: 'app-hero-graph',
  standalone: true,
  template: `
    <figure class="hero-fig">
      <svg #svg viewBox="0 0 680 540" role="img" [attr.aria-label]="ariaLabel" preserveAspectRatio="xMidYMid meet">
        <g class="edges">
          @for (e of graph.edges; track $index) {
            <line [attr.x1]="graph.nodes[e.a].x" [attr.y1]="graph.nodes[e.a].y" [attr.x2]="graph.nodes[e.b].x" [attr.y2]="graph.nodes[e.b].y"
              pathLength="1" [attr.data-a]="e.a" [attr.data-b]="e.b" class="e" />
          }
        </g>
        <g class="nodes">
          @for (n of graph.nodes; track n.id) {
            <circle [attr.cx]="n.x" [attr.cy]="n.y" [attr.r]="n.cluster < 0 ? 4.5 : 5.5" [attr.data-id]="n.id" class="n" [class.iso]="n.cluster < 0" />
          }
        </g>
      </svg>
      <figcaption class="hero-cap mono">
        <span>|V| {{ graph.nodes.length }}</span><span>|E| {{ graph.edges.length }}</span><span>{{ graph.components.length }} components</span>
        <span class="live" #live aria-hidden="true">breadth-first search</span>
      </figcaption>
    </figure>
  `,
  styles: `
    :host { display: block; }
    .hero-fig { margin: 0; position: relative; }
    svg { width: 100%; height: auto; display: block; overflow: visible; }
    .e { stroke: var(--line-strong); stroke-width: 1.2; stroke-dasharray: 1; stroke-dashoffset: 0; transition: stroke 0.25s; }
    .e.on { stroke: var(--accent); stroke-width: 1.8; }
    .n { fill: var(--surface-2); stroke: var(--ink-3); stroke-width: 1.2; transition: fill 0.25s, stroke 0.25s; }
    .n.iso { fill: transparent; stroke-dasharray: 2 2; }
    .n.on { fill: var(--accent); stroke: var(--accent); }
    .n.done { fill: var(--ink-2); stroke: var(--ink-2); }
    .e.done { stroke: var(--ink-3); }
    .hero-cap { display: flex; flex-wrap: wrap; gap: 6px 18px; margin-top: 10px; font-size: 11px; letter-spacing: 0.04em; color: var(--ink-3); text-transform: uppercase; }
    .live { color: var(--accent-strong); margin-left: auto; }
    @media (max-width: 640px) { .live { margin-left: 0; width: 100%; } }
  `,
})
export class HeroGraphComponent implements AfterViewInit, OnDestroy {
  private readonly zone = inject(NgZone);
  private readonly state = inject(WorkspaceStateService);
  private readonly svg = viewChild.required<ElementRef<SVGSVGElement>>('svg');
  private readonly live = viewChild.required<ElementRef<HTMLElement>>('live');

  readonly graph = buildHeroGraph();
  readonly ariaLabel = `Illustrative graph with ${this.graph.nodes.length} vertices, ${this.graph.edges.length} edges and ${this.graph.components.length} connected components, including isolated vertices.`;

  private timeline: GsapTimeline | null = null;
  private observer: IntersectionObserver | null = null;
  private destroyed = false;

  ngAfterViewInit(): void {
    if (this.state.reducedMotion()) {
      this.drawStatic();
      return;
    }
    this.zone.runOutsideAngular(() => {
      import('gsap')
        .then(({ gsap }) => {
          if (!this.destroyed) this.animate(gsap);
        })
        .catch(() => this.drawStatic()); // animation is decorative; the graph is already drawn
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.timeline?.kill();
    this.observer?.disconnect();
  }

  private drawStatic(): void {
    const root = this.svg().nativeElement;
    const first = new Set(this.graph.components[0]);
    root.querySelectorAll<SVGCircleElement>('circle.n').forEach((c) => {
      if (first.has(Number(c.dataset['id']))) c.classList.add('on');
    });
    root.querySelectorAll<SVGLineElement>('line.e').forEach((l) => {
      if (first.has(Number(l.dataset['a']))) l.classList.add('on');
    });
    this.live().nativeElement.textContent = `largest component · ${first.size} vertices`;
  }

  private animate(gsap: any): void {
    const root = this.svg().nativeElement;
    const circles = new Map<number, SVGCircleElement>();
    root.querySelectorAll<SVGCircleElement>('circle.n').forEach((c) => circles.set(Number(c.dataset['id']), c));
    const lines = [...root.querySelectorAll<SVGLineElement>('line.e')];
    const live = this.live().nativeElement;
    const comps = this.graph.components;

    const tl = gsap.timeline({ defaults: { ease: 'power2.out' } });
    // 1. Construction: edges draw in, vertices appear.
    tl.fromTo(lines, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, stagger: 0.012 }, 0);
    tl.fromTo([...circles.values()], { opacity: 0 }, { opacity: 1, duration: 0.5, stagger: 0.012 }, 0.1);

    // 2. Traversal loop: BFS discovers one component at a time.
    const loop = gsap.timeline({ repeat: -1, repeatDelay: 1.2 });
    const step = 0.11;
    comps.forEach((comp, ci) => {
      const inComp = new Set(comp);
      const compLines = lines.filter((l) => inComp.has(Number(l.dataset['a'])));
      loop.call(() => {
        live.textContent = comp.length === 1 ? `component ${ci + 1} / ${comps.length} · isolated vertex` : `component ${ci + 1} / ${comps.length} · ${comp.length} vertices`;
      });
      const visited = new Set<number>();
      comp.forEach((v) => {
        loop.call(() => {
          circles.get(v)?.classList.add('on');
          visited.add(v);
          for (const l of compLines) {
            const a = Number(l.dataset['a']);
            const b = Number(l.dataset['b']);
            if ((a === v && visited.has(b)) || (b === v && visited.has(a))) l.classList.add('on');
          }
        }, undefined, `+=${step}`);
      });
      loop.call(() => {
        comp.forEach((v) => {
          circles.get(v)?.classList.remove('on');
          circles.get(v)?.classList.add('done');
        });
        compLines.forEach((l) => {
          l.classList.remove('on');
          l.classList.add('done');
        });
        visited.clear();
      }, undefined, '+=0.45');
    });
    loop.call(() => {
      live.textContent = `${comps.length} components found`;
    });
    loop.call(() => {
      circles.forEach((c) => c.classList.remove('done', 'on'));
      lines.forEach((l) => l.classList.remove('done', 'on'));
    }, undefined, '+=2');
    tl.add(loop, '+=0.2');
    this.timeline = tl;

    // Pause when off-screen to keep the main thread quiet while reading below the fold.
    this.observer = new IntersectionObserver(([entry]) => (entry.isIntersecting ? tl.resume() : tl.pause()), { threshold: 0.05 });
    this.observer.observe(root);
  }
}
