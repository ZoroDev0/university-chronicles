import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  effect,
  inject,
  input,
  output,
  untracked,
  viewChild,
} from '@angular/core';
import cytoscape, { Core, ElementDefinition, LayoutOptions } from 'cytoscape';
import { WorkspaceStateService } from '../../core/services/workspace-state.service';

export interface GraphVisualNode {
  id: string;
  label: string;
  degree: number;
  componentRank?: number | null;
  isolated?: boolean;
  /** Visual emphasis independent of selection (e.g. a newly merged pair). */
  emphasis?: boolean;
  raw?: unknown;
}

export interface GraphVisualEdge {
  id: string;
  source: string;
  target: string;
  relationshipType?: string | null;
  edgeSign?: number | null;
  weight?: number | null;
  emphasis?: boolean;
  raw?: unknown;
}

export type GraphLayout = 'cose' | 'concentric' | 'circle' | 'grid' | 'breadthfirst';

/** Component colours in fixed rank order (validated reference hues); rank > 8 folds to neutral. */
const COMPONENT_HUES_DARK = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'];
const COMPONENT_HUES_LIGHT = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];

export function componentHue(rank: number | null | undefined, theme: 'dark' | 'light'): string | null {
  if (!rank || rank < 1 || rank > 8) return null;
  return (theme === 'dark' ? COMPONENT_HUES_DARK : COMPONENT_HUES_LIGHT)[rank - 1];
}

/**
 * Cytoscape.js canvas. Elements are diffed by identity on input change; the instance and
 * observers are destroyed with the component. Cytoscape runs outside the Angular zone and
 * re-enters it only to emit selection events.
 */
@Component({
  selector: 'app-graph-canvas',
  standalone: true,
  template: `<div #canvas class="cy" [style.height]="height()" role="application" [attr.aria-label]="ariaLabel()" tabindex="0"></div>`,
  styles: `
    :host { display: block; position: relative; min-width: 0; }
    .cy {
      width: 100%;
      background-color: var(--bg-sunken);
      background-image: radial-gradient(var(--graph-dot) 1px, transparent 1px);
      background-size: 18px 18px;
      outline: none;
    }
    .cy:focus-visible { box-shadow: inset 0 0 0 2px var(--focus-ring); }
  `,
})
export class CytoscapeGraphComponent implements AfterViewInit, OnDestroy {
  readonly nodes = input<GraphVisualNode[]>([]);
  readonly edges = input<GraphVisualEdge[]>([]);
  readonly directed = input(false);
  readonly layout = input<GraphLayout>('cose');
  readonly height = input('560px');
  readonly showLabels = input<'auto' | 'always' | 'never'>('auto');
  readonly colorByComponent = input(true);
  readonly ariaLabel = input('Interactive network graph. Select a vertex to inspect it.');

  readonly nodeSelected = output<GraphVisualNode | null>();
  readonly edgeSelected = output<GraphVisualEdge | null>();
  /** Double-click / double-tap on a vertex: request neighbourhood expansion. */
  readonly nodeExpand = output<GraphVisualNode>();

  private readonly canvas = viewChild.required<ElementRef<HTMLDivElement>>('canvas');
  private readonly state = inject(WorkspaceStateService);
  private readonly zone = inject(NgZone);
  private cy: Core | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private lastTap = { id: '', at: 0 };

  constructor() {
    effect(() => {
      const nodes = this.nodes();
      const edges = this.edges();
      this.directed();
      this.colorByComponent();
      untracked(() => this.sync(nodes, edges));
    });
    effect(() => {
      this.layout();
      untracked(() => this.runLayout());
    });
    effect(() => {
      this.state.theme();
      this.showLabels();
      untracked(() => this.cy?.style(this.stylesheet() as never));
    });
  }

  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => {
      this.cy = cytoscape({
        container: this.canvas().nativeElement,
        style: this.stylesheet() as never,
        minZoom: 0.1,
        maxZoom: 5,
        wheelSensitivity: 0.3,
        boxSelectionEnabled: false,
        pixelRatio: 'auto',
      });
      this.bindEvents();
      this.sync(this.nodes(), this.edges());
      this.resizeObserver = new ResizeObserver(() => this.cy?.resize());
      this.resizeObserver.observe(this.canvas().nativeElement);
    });
  }

  private activeLayout: cytoscape.Layouts | null = null;

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    // An animated layout or viewport animation still in flight would otherwise fire its
    // next frame against a destroyed renderer ("Cannot read properties of null (reading 'notify')").
    this.activeLayout?.stop();
    this.activeLayout = null;
    if (this.cy) {
      this.cy.stop(true, false);
      this.cy.elements().stop(true, false);
      this.cy.destroy();
    }
    this.cy = null;
  }

  // ------------------------------------------------------------ public controls

  zoomBy(factor: number): void {
    if (!this.cy) return;
    this.cy.zoom({
      level: this.cy.zoom() * factor,
      renderedPosition: { x: this.cy.width() / 2, y: this.cy.height() / 2 },
    });
  }

  fit(): void {
    this.cy?.animate({ fit: { eles: this.cy.elements(), padding: 40 } }, { duration: this.motionMs(260) });
  }

  resetLayout(): void {
    this.runLayout();
  }

  clearSelection(): void {
    if (!this.cy) return;
    this.cy.elements().unselect().removeClass('dim focus');
  }

  /** Select a vertex, dim everything outside its closed neighbourhood and centre it. */
  focusNode(id: string): boolean {
    if (!this.cy) return false;
    const node = this.cy.getElementById(id);
    if (node.empty()) return false;
    this.cy.elements().unselect();
    node.select();
    this.highlightNeighbourhood(node);
    this.cy.animate({ center: { eles: node }, zoom: Math.max(this.cy.zoom(), 1.2) }, { duration: this.motionMs(300) });
    return true;
  }

  // ------------------------------------------------------------ internals

  private bindEvents(): void {
    const cy = this.cy!;
    cy.on('tap', 'node', (evt) => {
      const node = evt.target;
      const meta = node.data('_meta') as GraphVisualNode;
      this.highlightNeighbourhood(node);
      const now = Date.now();
      const isDouble = this.lastTap.id === node.id() && now - this.lastTap.at < 350;
      this.lastTap = { id: node.id(), at: now };
      this.zone.run(() => {
        this.edgeSelected.emit(null);
        this.nodeSelected.emit(meta);
        if (isDouble) this.nodeExpand.emit(meta);
      });
    });
    cy.on('tap', 'edge', (evt) => {
      const edge = evt.target;
      cy.elements().removeClass('dim focus');
      edge.connectedNodes().addClass('focus');
      this.zone.run(() => {
        this.nodeSelected.emit(null);
        this.edgeSelected.emit(edge.data('_meta') as GraphVisualEdge);
      });
    });
    cy.on('tap', (evt) => {
      if (evt.target !== cy) return;
      cy.elements().removeClass('dim focus');
      this.zone.run(() => {
        this.nodeSelected.emit(null);
        this.edgeSelected.emit(null);
      });
    });
  }

  private highlightNeighbourhood(node: cytoscape.NodeSingular): void {
    if (!this.cy) return;
    const hood = node.closedNeighborhood();
    this.cy.batch(() => {
      this.cy!.elements().addClass('dim').removeClass('focus');
      hood.removeClass('dim').addClass('focus');
    });
  }

  private sync(nodes: GraphVisualNode[], edges: GraphVisualEdge[]): void {
    if (!this.cy) return;
    const theme = this.state.theme();
    const ids = new Set(nodes.map((n) => n.id));
    const els: ElementDefinition[] = [];
    for (const n of nodes) {
      const hue = this.colorByComponent() ? componentHue(n.componentRank, theme) : null;
      els.push({
        group: 'nodes',
        data: {
          id: n.id,
          label: n.label,
          size: Math.min(30, 10 + Math.log2((n.degree || 0) + 1) * 4),
          hue: hue ?? '',
          _meta: n,
        },
        classes: [n.isolated || n.degree === 0 ? 'isolated' : '', hue ? 'hued' : '', n.emphasis ? 'emph' : '']
          .filter(Boolean)
          .join(' '),
      });
    }
    for (const e of edges) {
      if (!ids.has(e.source) || !ids.has(e.target)) continue;
      els.push({
        group: 'edges',
        data: { id: `e:${e.id}`, source: e.source, target: e.target, _meta: e },
        classes: [e.edgeSign && e.edgeSign < 0 ? 'neg' : '', e.emphasis ? 'emph' : ''].filter(Boolean).join(' '),
      });
    }
    this.cy.batch(() => {
      this.cy!.elements().remove();
      this.cy!.add(els);
    });
    this.cy.style(this.stylesheet() as never);
    this.runLayout();
  }

  private runLayout(): void {
    if (!this.cy || this.cy.nodes().length === 0) return;
    const n = this.cy.nodes().length;
    // Force-directed layout is O(n²) per iteration; fall back to cheaper layouts for big views.
    const name: GraphLayout = this.layout() === 'cose' && n > 700 ? 'concentric' : this.layout();
    const animate = !this.state.reducedMotion() && n <= 250;
    const opts: Record<string, unknown> = { name, animate, animationDuration: 380, padding: 32, fit: true };
    if (name === 'cose') {
      Object.assign(opts, {
        // 'end' computes positions synchronously and then tweens them with core animations.
        // animate:true would run cose's own rAF loop, which calls cy.fit() after destroy.
        animate: animate ? 'end' : false,
        idealEdgeLength: () => 56,
        nodeRepulsion: () => 6500,
        gravity: 0.6,
        numIter: n > 300 ? 600 : 1000,
        randomize: true,
        componentSpacing: 60,
        nodeOverlap: 8,
      });
    }
    if (name === 'concentric') {
      Object.assign(opts, { concentric: (node: cytoscape.NodeSingular) => node.degree(false), levelWidth: () => 2, minNodeSpacing: 8 });
    }
    this.activeLayout?.stop();
    this.activeLayout = this.cy.layout(opts as unknown as LayoutOptions);
    this.activeLayout.run();
    // Hide edges while panning large graphs to keep interaction fluid.
    (this.cy as unknown as { hideEdgesOnViewport?: boolean }).hideEdgesOnViewport = n > 500;
  }

  private motionMs(ms: number): number {
    return this.state.reducedMotion() ? 0 : ms;
  }

  private stylesheet(): unknown[] {
    const cs = getComputedStyle(document.documentElement);
    const v = (p: string) => cs.getPropertyValue(p).trim();
    const node = v('--graph-node');
    const nodeLine = v('--graph-node-line');
    const edge = v('--graph-edge');
    const ink = v('--ink');
    const ink3 = v('--ink-3');
    const accent = v('--accent');
    const bad = v('--bad');
    const bg = v('--bg-sunken');
    const count = this.nodes().length;
    const labels = this.showLabels();
    const labelRule = labels === 'always' || (labels === 'auto' && count <= 40) ? 'data(label)' : '';

    return [
      {
        selector: 'node',
        style: {
          width: 'data(size)',
          height: 'data(size)',
          'background-color': node,
          'border-width': 1.25,
          'border-color': nodeLine,
          label: labelRule,
          color: ink3,
          'font-family': 'IBM Plex Mono, monospace',
          'font-size': 8,
          'text-valign': 'bottom',
          'text-margin-y': 4,
          'text-background-color': bg,
          'text-background-opacity': 0.75,
          'text-background-padding': '1px',
          'min-zoomed-font-size': 7,
          'transition-property': 'opacity',
          'transition-duration': 160,
        },
      },
      { selector: 'node.hued', style: { 'background-color': 'data(hue)', 'border-color': 'data(hue)', 'background-opacity': 0.9 } },
      { selector: 'node.isolated', style: { 'background-color': bg, 'border-style': 'dashed', 'border-color': ink3 } },
      { selector: 'node.emph', style: { 'border-width': 2.5, 'border-color': accent } },
      { selector: 'node.focus', style: { label: 'data(label)', color: ink, 'z-index': 10 } },
      {
        selector: 'node:selected',
        style: {
          'border-width': 3,
          'border-color': accent,
          'overlay-color': accent,
          'overlay-opacity': 0.12,
          'overlay-padding': 6,
          label: 'data(label)',
          color: ink,
          'font-size': 10,
        },
      },
      {
        selector: 'edge',
        style: {
          width: 1,
          'line-color': edge,
          'curve-style': this.nodes().length > 400 ? 'haystack' : 'bezier',
          'target-arrow-shape': this.directed() ? 'triangle' : 'none',
          'target-arrow-color': edge,
          'arrow-scale': 0.6,
          opacity: 0.85,
        },
      },
      { selector: 'edge.neg', style: { 'line-style': 'dashed', 'line-color': bad, 'target-arrow-color': bad, opacity: 0.7 } },
      { selector: 'edge.emph', style: { width: 2.5, 'line-color': accent, 'target-arrow-color': accent, opacity: 1 } },
      { selector: 'edge.focus', style: { width: 1.8, 'line-color': ink3, 'target-arrow-color': ink3, opacity: 1 } },
      { selector: 'edge:selected', style: { width: 2.6, 'line-color': accent, 'target-arrow-color': accent, opacity: 1 } },
      { selector: '.dim', style: { opacity: 0.12 } },
    ];
  }
}
