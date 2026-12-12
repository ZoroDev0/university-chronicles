import { Component, DestroyRef, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { Subscription } from 'rxjs';
import {
  ApiProblemError,
  GraphEdgeDto,
  GraphNodeDto,
  GraphSummary,
  PagedApiResponse,
  SubgraphResponse,
} from '../../core/models/api.models';
import { ApiClientService, SubgraphMode } from '../../core/services/api-client.service';
import { ToastService } from '../../core/services/toast.service';
import { WorkspaceStateService } from '../../core/services/workspace-state.service';
import { fmtInt, fmtNum, humanize } from '../../core/util/format';
import { requestState } from '../../core/util/request-state';
import {
  CytoscapeGraphComponent,
  GraphLayout,
  GraphVisualEdge,
  GraphVisualNode,
  componentHue,
} from '../../shared/components/cytoscape-graph.component';
import { EpistemicNoticeComponent } from '../../shared/components/epistemic-notice.component';
import { ProblemNoticeComponent } from '../../shared/components/problem-notice.component';
import { StatePanelComponent } from '../../shared/components/state-panel.component';

/** Backend hard cap (fraudring.explorer.hard-max-nodes); the view never grows past it. */
export const VIEW_NODE_CAP = 1500;
const EDGE_CAP = 3000;

export function toVisualNode(n: GraphNodeDto): GraphVisualNode {
  return { id: n.externalId, label: n.externalId, degree: n.degree, componentRank: n.componentRank ?? null, isolated: n.degree === 0, raw: n };
}

export function toVisualEdge(e: GraphEdgeDto): GraphVisualEdge {
  return {
    id: String(e.id),
    source: e.sourceExternalId,
    target: e.targetExternalId,
    relationshipType: e.relationshipType,
    edgeSign: e.edgeSign ?? null,
    weight: e.weight ?? null,
    raw: e,
  };
}

/** Merge a fetched subgraph into the current view without duplicating vertices/edges, respecting caps. */
export function mergeSubgraph(
  nodes: GraphNodeDto[],
  edges: GraphEdgeDto[],
  add: SubgraphResponse,
  nodeCap = VIEW_NODE_CAP
): { nodes: GraphNodeDto[]; edges: GraphEdgeDto[]; added: number; capped: boolean } {
  const byId = new Map(nodes.map((n) => [n.externalId, n]));
  let added = 0;
  let capped = false;
  for (const n of add.nodes) {
    const prev = byId.get(n.externalId);
    if (prev) {
      // Keep a known component rank if the new payload has none.
      if (prev.componentRank == null && n.componentRank != null) byId.set(n.externalId, { ...prev, componentRank: n.componentRank });
      continue;
    }
    if (byId.size >= nodeCap) {
      capped = true;
      break;
    }
    byId.set(n.externalId, n);
    added++;
  }
  const edgeIds = new Set(edges.map((e) => e.id));
  const outEdges = [...edges];
  for (const e of add.edges) {
    if (edgeIds.has(e.id) || outEdges.length >= EDGE_CAP) continue;
    if (!byId.has(e.sourceExternalId) || !byId.has(e.targetExternalId)) continue;
    edgeIds.add(e.id);
    outEdges.push(e);
  }
  return { nodes: [...byId.values()], edges: outEdges, added, capped };
}

@Component({
  selector: 'app-graph-explorer',
  standalone: true,
  imports: [FormsModule, LucideAngularModule, CytoscapeGraphComponent, StatePanelComponent, ProblemNoticeComponent, EpistemicNoticeComponent],
  templateUrl: './graph-explorer.component.html',
  styleUrl: './graph-explorer.component.scss',
})
export class GraphExplorerComponent {
  private readonly api = inject(ApiClientService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  readonly state = inject(WorkspaceStateService);

  /** Query params (withComponentInputBinding): ?node=EXTERNAL_ID, ?component=RANK */
  readonly node = input<string | undefined>();
  readonly component = input<string | undefined>();

  private readonly graph = viewChild(CytoscapeGraphComponent);

  readonly fmtInt = fmtInt;
  readonly fmtNum = fmtNum;
  readonly humanize = humanize;
  readonly nodeCap = VIEW_NODE_CAP;

  readonly summary = requestState<GraphSummary>();
  readonly sub = requestState<SubgraphResponse>();
  readonly searchResults = requestState<PagedApiResponse<GraphNodeDto>>();

  // view model
  readonly viewNodes = signal<GraphNodeDto[]>([]);
  readonly viewEdges = signal<GraphEdgeDto[]>([]);
  readonly viewSource = signal<string>('');
  readonly truncated = signal(false);
  readonly visualNodes = computed(() => this.viewNodes().map(toVisualNode));
  readonly visualEdges = computed(() => this.viewEdges().map(toVisualEdge));

  // controls
  readonly modes: { key: SubgraphMode; label: string }[] = [
    { key: 'TOP_COMPONENTS', label: 'Top components' },
    { key: 'COMPONENT', label: 'One component' },
    { key: 'SAMPLE', label: 'Sample' },
    { key: 'ISOLATED', label: 'Isolated' },
  ];
  readonly layouts: GraphLayout[] = ['cose', 'concentric', 'circle', 'grid', 'breadthfirst'];
  readonly sizes = [100, 250, 500, 1000, 1500];
  mode: SubgraphMode = 'TOP_COMPONENTS';
  componentRank = 1;
  relationshipType = '';
  maxNodes = 250;
  includeIsolated = false;
  readonly layout = signal<GraphLayout>('cose');
  readonly labels = signal<'auto' | 'always' | 'never'>('auto');
  readonly colorByComponent = signal(true);
  depth = 1;

  // selection
  readonly selectedNode = signal<GraphNodeDto | null>(null);
  readonly selectedEdge = signal<GraphEdgeDto | null>(null);
  readonly expanding = signal(false);
  readonly expandError = signal<ApiProblemError | null>(null);
  private expandSub: Subscription | null = null;

  // search
  searchText = '';
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  readonly hasVerified = computed(() => !!this.summary.data()?.latestVerifiedExperimentId);
  readonly componentOptions = computed(() => {
    const n = Math.min(this.summary.data()?.verifiedComponentCount ?? 0, 200);
    return Array.from({ length: n }, (_, i) => i + 1);
  });
  readonly selectedNeighbourCount = computed(() => {
    const s = this.selectedNode();
    if (!s) return 0;
    const id = s.externalId;
    const set = new Set<string>();
    for (const e of this.viewEdges()) {
      if (e.sourceExternalId === id) set.add(e.targetExternalId);
      else if (e.targetExternalId === id) set.add(e.sourceExternalId);
    }
    return set.size;
  });

  private lastDatasetId: string | null = null;
  private pendingFocus: string | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.expandSub?.unsubscribe();
      if (this.searchTimer) clearTimeout(this.searchTimer);
    });

    // Dataset change → cancel everything in flight and reload (latest-wins in RequestState).
    effect(() => {
      const id = this.state.activeDatasetId();
      untracked(() => {
        if (id === this.lastDatasetId) return;
        this.lastDatasetId = id;
        this.resetView();
        if (!id) {
          this.summary.reset();
          return;
        }
        this.summary.load(this.api.getGraphSummary(id), {
          keepData: false,
          onSuccess: (s) => this.initialLoad(s),
        });
      });
    });
  }

  retrySummary(): void {
    const id = this.state.activeDatasetId();
    if (!id) return;
    this.summary.load(this.api.getGraphSummary(id), { keepData: false, onSuccess: (s) => this.initialLoad(s) });
  }

  private initialLoad(s: GraphSummary): void {
    const node = this.node();
    const comp = Number(this.component());
    if (node) {
      this.loadNeighbourhoodOnly(node);
      return;
    }
    if (comp >= 1 && s.latestVerifiedExperimentId) {
      this.mode = 'COMPONENT';
      this.componentRank = comp;
    } else if (!s.latestVerifiedExperimentId && this.mode === 'COMPONENT') {
      this.mode = 'TOP_COMPONENTS';
    }
    this.loadView();
  }

  private resetView(): void {
    this.sub.reset();
    this.expandSub?.unsubscribe();
    this.expanding.set(false);
    this.viewNodes.set([]);
    this.viewEdges.set([]);
    this.viewSource.set('');
    this.truncated.set(false);
    this.selectedNode.set(null);
    this.selectedEdge.set(null);
    this.searchResults.reset();
    this.relationshipType = '';
  }

  // ---------------------------------------------------------------- loading

  loadView(): void {
    const id = this.state.activeDatasetId();
    if (!id) return;
    if (this.mode === 'COMPONENT' && !this.hasVerified()) this.mode = 'TOP_COMPONENTS';
    this.selectedNode.set(null);
    this.selectedEdge.set(null);
    this.expandError.set(null);
    const maxNodes = Math.min(this.maxNodes, VIEW_NODE_CAP);
    this.sub.load(
      this.api.getSubgraph(id, {
        mode: this.mode,
        componentRank: this.mode === 'COMPONENT' ? this.componentRank : undefined,
        relationshipType: this.relationshipType || undefined,
        includeIsolated: this.mode === 'SAMPLE' ? this.includeIsolated : undefined,
        maxNodes,
        maxEdges: Math.min(EDGE_CAP, maxNodes * 3),
      }),
      {
        onSuccess: (res) => {
          this.viewNodes.set(res.nodes);
          this.viewEdges.set(res.edges);
          this.truncated.set(res.truncated);
          const label = this.modes.find((m) => m.key === this.mode)?.label ?? this.mode;
          this.viewSource.set(this.mode === 'COMPONENT' ? `Component #${this.componentRank}` : label);
        },
      }
    );
  }

  /** Replace the view with the neighbourhood of one vertex. */
  loadNeighbourhoodOnly(externalId: string): void {
    const id = this.state.activeDatasetId();
    if (!id) return;
    this.selectedEdge.set(null);
    this.expandError.set(null);
    this.pendingFocus = externalId;
    this.sub.load(
      this.api.getNeighborhood(id, externalId, { depth: this.depth, relationshipType: this.relationshipType || undefined, maxNodes: 500 }),
      {
        onSuccess: (res) => {
          this.viewNodes.set(res.nodes);
          this.viewEdges.set(res.edges);
          this.truncated.set(res.truncated);
          this.viewSource.set(`Neighbourhood of ${externalId} · depth ${this.depth}`);
          this.selectedNode.set(res.nodes.find((n) => n.externalId === externalId) ?? null);
          this.focusLater(externalId);
        },
      }
    );
  }

  /** Add the neighbourhood of the selected vertex to the current view. */
  expand(externalId: string): void {
    const id = this.state.activeDatasetId();
    if (!id || this.expanding()) return;
    if (this.viewNodes().length >= VIEW_NODE_CAP) {
      this.toast.show('warning', 'View limit reached', `The explorer holds at most ${VIEW_NODE_CAP} vertices. Narrow the view first.`);
      return;
    }
    this.expanding.set(true);
    this.expandError.set(null);
    this.expandSub?.unsubscribe();
    this.expandSub = this.api
      .getNeighborhood(id, externalId, { depth: this.depth, relationshipType: this.relationshipType || undefined, maxNodes: 200 })
      .subscribe({
        next: (res) => {
          const merged = mergeSubgraph(this.viewNodes(), this.viewEdges(), res);
          this.viewNodes.set(merged.nodes);
          this.viewEdges.set(merged.edges);
          this.expanding.set(false);
          if (merged.capped) this.truncated.set(true);
          this.toast.show('info', merged.added ? `${merged.added} vertices added` : 'No new vertices', `Neighbourhood of ${externalId}${merged.capped ? ' (view limit reached)' : ''}`, 2500);
          this.focusLater(externalId);
        },
        error: (err: ApiProblemError) => {
          this.expanding.set(false);
          this.expandError.set(err);
        },
      });
  }

  private focusLater(externalId: string): void {
    this.pendingFocus = externalId;
    // Wait for the canvas effect to apply the new elements and start its layout.
    setTimeout(() => {
      if (this.pendingFocus === externalId) this.graph()?.focusNode(externalId);
      this.pendingFocus = null;
    }, 450);
  }

  // ---------------------------------------------------------------- selection

  onNodeSelected(n: GraphVisualNode | null): void {
    this.selectedEdge.set(null);
    this.selectedNode.set(n ? ((n.raw as GraphNodeDto) ?? null) : null);
    this.expandError.set(null);
  }

  onEdgeSelected(e: GraphVisualEdge | null): void {
    this.selectedNode.set(null);
    this.selectedEdge.set(e ? ((e.raw as GraphEdgeDto) ?? null) : null);
  }

  selectById(externalId: string): void {
    const n = this.viewNodes().find((v) => v.externalId === externalId);
    if (n && this.graph()?.focusNode(externalId)) {
      this.selectedEdge.set(null);
      this.selectedNode.set(n);
    } else {
      this.loadNeighbourhoodOnly(externalId);
    }
  }

  clearSelection(): void {
    this.graph()?.clearSelection();
    this.selectedNode.set(null);
    this.selectedEdge.set(null);
  }

  hue(rank: number | null | undefined): string | null {
    return componentHue(rank, this.state.theme());
  }

  copy(text: string): void {
    navigator.clipboard?.writeText(text).then(
      () => this.toast.show('info', 'Copied', text, 1800),
      () => this.toast.show('warning', 'Clipboard unavailable', 'Copy the identifier manually.')
    );
  }

  openComponent(rank: number): void {
    this.mode = 'COMPONENT';
    this.componentRank = rank;
    this.loadView();
  }

  // ---------------------------------------------------------------- search

  onSearch(): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    const q = this.searchText.trim();
    const id = this.state.activeDatasetId();
    if (!q || !id) {
      this.searchResults.reset();
      return;
    }
    this.searchTimer = setTimeout(() => {
      this.searchResults.load(this.api.listGraphNodes(id, { search: q, size: 12 }));
    }, 250);
  }

  submitSearch(): void {
    const q = this.searchText.trim();
    if (!q) return;
    const exact = this.searchResults.data()?.data.find((n) => n.externalId.toLowerCase() === q.toLowerCase());
    if (exact) this.selectById(exact.externalId);
    else if (this.searchResults.data()?.data.length === 1) this.selectById(this.searchResults.data()!.data[0].externalId);
    else this.onSearch();
  }

  // ---------------------------------------------------------------- canvas controls

  zoomIn(): void {
    this.graph()?.zoomBy(1.25);
  }
  zoomOut(): void {
    this.graph()?.zoomBy(0.8);
  }
  fit(): void {
    this.graph()?.fit();
  }
  relayout(): void {
    this.graph()?.resetLayout();
  }

  goToLab(): void {
    this.router.navigate(['/app/algorithm-lab']);
  }
}
