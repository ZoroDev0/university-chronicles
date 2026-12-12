import { Component, computed, signal } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

type ConceptAlgo = 'DFS' | 'BFS' | 'DSU';

interface ConceptStep {
  label: string;
  visited: string[];
  activeEdge?: [string, string];
  structureLabel: string;
  structureState: string;
  components: number;
}

/**
 * Interactive conceptual illustration comparing DFS (LIFO stack), BFS (FIFO queue),
 * and Disjoint Set Union (path compression + union by size) on a small 6-node graph.
 * Strictly conceptual — never fabricates benchmark latency numbers.
 */
@Component({
  selector: 'app-algorithm-visualizer-strip',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <div class="algo-strip">
      <div class="algo-tabs" role="tablist" aria-label="Select graph algorithm concept">
        @for (a of algos; track a.key) {
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="selectedAlgo() === a.key"
            class="algo-tab"
            [class.active]="selectedAlgo() === a.key"
            (click)="selectAlgo(a.key)"
          >
            <span class="mono tab-tag">{{ a.complexity }}</span>
            <strong>{{ a.title }}</strong>
            <span>{{ a.subtitle }}</span>
          </button>
        }
      </div>

      <div class="algo-stage">
        <div class="stage-graph">
          <svg viewBox="0 0 420 220" class="concept-svg" aria-label="Conceptual algorithm traversal graph">
            @for (e of edges; track e[0] + e[1]) {
              <line
                [attr.x1]="pos[e[0]].x"
                [attr.y1]="pos[e[0]].y"
                [attr.x2]="pos[e[1]].x"
                [attr.y2]="pos[e[1]].y"
                [attr.stroke]="isActiveEdge(e[0], e[1]) ? 'var(--accent)' : 'var(--line-strong)'"
                [attr.stroke-width]="isActiveEdge(e[0], e[1]) ? 2.4 : 1.4"
              />
            }
            @for (n of nodeKeys; track n) {
              <g>
                <circle
                  [attr.cx]="pos[n].x"
                  [attr.cy]="pos[n].y"
                  r="17"
                  [attr.fill]="isVisited(n) ? 'var(--accent-wash)' : 'var(--surface-1)'"
                  [attr.stroke]="isVisited(n) ? 'var(--accent)' : 'var(--line-strong)'"
                  [attr.stroke-width]="isVisited(n) ? 2 : 1.4"
                />
                <text
                  [attr.x]="pos[n].x"
                  [attr.y]="pos[n].y + 4"
                  text-anchor="middle"
                  font-family="IBM Plex Mono, monospace"
                  font-size="11"
                  [attr.fill]="isVisited(n) ? 'var(--accent)' : 'var(--ink)'"
                >
                  {{ n }}
                </text>
              </g>
            }
          </svg>
        </div>

        <div class="stage-meta">
          <div class="label">Step {{ stepIdx() + 1 }} of {{ steps().length }}</div>
          <p class="step-text">{{ currentStep().label }}</p>

          <div class="struct-box">
            <span class="label">{{ currentStep().structureLabel }}</span>
            <code class="mono struct-code">{{ currentStep().structureState }}</code>
          </div>

          <div class="stage-footer">
            <span class="mono comp">Components · {{ currentStep().components }}</span>
            <div class="step-controls">
              <button type="button" class="btn btn-sm btn-icon" aria-label="Previous step" [disabled]="stepIdx() === 0" (click)="prev()">
                <lucide-icon name="chevron-left" [size]="15" [strokeWidth]="1.5" />
              </button>
              <button
                type="button"
                class="btn btn-sm btn-primary"
                (click)="next()"
              >
                {{ stepIdx() === steps().length - 1 ? 'Restart' : 'Next step' }}
                <lucide-icon name="chevron-right" [size]="14" [strokeWidth]="1.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: `
    .algo-strip {
      overflow: hidden;
    }
    .algo-tabs {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 24px;
      @media (max-width: 768px) {
        grid-template-columns: 1fr;
      }
    }
    .algo-tab {
      text-align: left;
      padding: 14px 0 16px;
      background: transparent;
      border: 0;
      border-top: 1px solid var(--line);
      cursor: pointer;
      color: inherit;
      font: inherit;
      display: flex;
      flex-direction: column;
      gap: 4px;
      transition: border-color var(--dur-2) var(--ease-out), opacity var(--dur-2);
      opacity: 0.6;

      &:hover { opacity: 1; }
      &:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 4px; }
      &.active {
        opacity: 1;
        border-top-color: var(--accent);
        .tab-tag { color: var(--accent); }
      }
      .tab-tag { font-size: 11px; color: var(--ink-3); }
      strong { font-size: 15px; color: var(--ink); }
      span:last-child { font-size: 12.5px; color: var(--ink-2); }
    }
    .algo-stage {
      display: grid;
      grid-template-columns: 1.15fr 1fr;
      gap: 40px;
      padding: 32px 0 0;
      align-items: center;
      @media (max-width: 860px) {
        grid-template-columns: 1fr;
      }
    }
    .stage-graph {
      padding: 0;
    }
    .concept-svg {
      width: 100%;
      height: auto;
      display: block;
    }
    .stage-meta {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .step-text {
      margin: 0;
      font-size: 14px;
      color: var(--ink);
      min-height: 44px;
    }
    .struct-box {
      padding: 2px 0 2px 14px;
      border-left: 2px solid var(--accent-line);
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .struct-code {
      font-size: 12px;
      color: var(--accent);
      word-break: break-word;
    }
    .stage-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .comp { font-size: 12px; color: var(--ink-2); letter-spacing: 0.04em; }
    .step-controls {
      display: flex;
      gap: 8px;
    }
  `,
})
export class AlgorithmVisualizerStripComponent {
  readonly algos: Array<{ key: ConceptAlgo; title: string; subtitle: string; complexity: string }> = [
    { key: 'DFS', title: 'Depth-First Search', subtitle: 'Iterative LIFO stack dives deep down each branch.', complexity: 'O(V + E) · STACK' },
    { key: 'BFS', title: 'Breadth-First Search', subtitle: 'Iterative FIFO queue expands concentric hop layers.', complexity: 'O(V + E) · QUEUE' },
    { key: 'DSU', title: 'Disjoint Set Union', subtitle: 'Path compression + union by size merges edge streams.', complexity: 'O(α(V)) AMORTIZED' },
  ];

  readonly nodeKeys = ['A', 'B', 'C', 'D', 'E', 'F'];
  readonly pos: Record<string, { x: number; y: number }> = {
    A: { x: 64, y: 110 },
    B: { x: 162, y: 54 },
    C: { x: 162, y: 166 },
    D: { x: 266, y: 54 },
    E: { x: 266, y: 166 },
    F: { x: 358, y: 110 },
  };
  readonly edges: [string, string][] = [
    ['A', 'B'],
    ['A', 'C'],
    ['B', 'D'],
    ['C', 'E'],
    ['D', 'E'],
  ];

  private readonly scenarioMap: Record<ConceptAlgo, ConceptStep[]> = {
    DFS: [
      { label: 'Push seed vertex A onto explicit primitive stack and begin Component 1.', visited: ['A'], structureLabel: 'LIFO STACK (TOP -> RIGHT)', structureState: '[ A ]', components: 1 },
      { label: 'Pop A; push unvisited neighbors C then B so B pops next.', visited: ['A', 'B', 'C'], activeEdge: ['A', 'B'], structureLabel: 'LIFO STACK', structureState: '[ C, B ]', components: 1 },
      { label: 'Pop B; dive deep into D before exploring C.', visited: ['A', 'B', 'C', 'D'], activeEdge: ['B', 'D'], structureLabel: 'LIFO STACK', structureState: '[ C, D ]', components: 1 },
      { label: 'Pop D; follow chord (D, E) to reach E; finish Component 1 ({A..E}).', visited: ['A', 'B', 'C', 'D', 'E'], activeEdge: ['D', 'E'], structureLabel: 'LIFO STACK', structureState: '[ C, E ] -> [ ]', components: 1 },
      { label: 'Scan remaining vertex F (degree 0): isolated singleton Component 2.', visited: ['A', 'B', 'C', 'D', 'E', 'F'], structureLabel: 'PARTITION COMPLETE', structureState: 'C1={A,B,C,D,E} · C2={F}', components: 2 },
    ],
    BFS: [
      { label: 'Enqueue seed vertex A into primitive FIFO queue at hop distance 0.', visited: ['A'], structureLabel: 'FIFO QUEUE (FRONT -> LEFT)', structureState: '[ A ]', components: 1 },
      { label: 'Dequeue A; enqueue all 1-hop neighbors B and C simultaneously.', visited: ['A', 'B', 'C'], activeEdge: ['A', 'C'], structureLabel: 'FIFO QUEUE', structureState: '[ B, C ]', components: 1 },
      { label: 'Dequeue B and C (layer 1); enqueue layer 2 vertices D and E.', visited: ['A', 'B', 'C', 'D', 'E'], activeEdge: ['C', 'E'], structureLabel: 'FIFO QUEUE', structureState: '[ D, E ]', components: 1 },
      { label: 'Dequeue D and E; edge (D, E) already visited. Component 1 closed.', visited: ['A', 'B', 'C', 'D', 'E'], activeEdge: ['D', 'E'], structureLabel: 'FIFO QUEUE', structureState: '[ ]', components: 1 },
      { label: 'Remaining vertex F forms singleton Component 2 — identical partition to DFS.', visited: ['A', 'B', 'C', 'D', 'E', 'F'], structureLabel: 'PARTITION COMPLETE', structureState: 'C1={A,B,C,D,E} · C2={F}', components: 2 },
    ],
    DSU: [
      { label: 'Initialize 6 isolated singleton sets: parent[v] = v, size[v] = 1.', visited: [], structureLabel: 'PARENT[] / SETS', structureState: 'A:A B:B C:C D:D E:E F:F', components: 6 },
      { label: 'Union(A, B) & Union(A, C): equal sizes tie-break to the smaller index, so B and C attach under root A (2 merges).', visited: ['A', 'B', 'C'], activeEdge: ['A', 'B'], structureLabel: 'PARENT[] AFTER 2 MERGES', structureState: 'A:A B:A C:A D:D E:E F:F', components: 4 },
      { label: 'Union(B, D) & Union(C, E): find(B) = find(C) = A, so the singleton roots D and E attach under the larger root A (union by size).', visited: ['A', 'B', 'C', 'D', 'E'], activeEdge: ['B', 'D'], structureLabel: 'PARENT[] AFTER 4 MERGES', structureState: 'A:A B:A C:A D:A E:A F:F', components: 2 },
      { label: 'Union(D, E): find(D)==find(E)==A — classified as REDUNDANT union; components unchanged.', visited: ['A', 'B', 'C', 'D', 'E'], activeEdge: ['D', 'E'], structureLabel: 'REDUNDANT UNION DETECTED', structureState: 'successful=4 · redundant=1 · C=2', components: 2 },
    ],
  };

  readonly selectedAlgo = signal<ConceptAlgo>('DFS');
  readonly stepIdx = signal(0);
  readonly steps = computed(() => this.scenarioMap[this.selectedAlgo()]);
  readonly currentStep = computed(() => this.steps()[this.stepIdx()]);

  selectAlgo(a: ConceptAlgo): void {
    this.selectedAlgo.set(a);
    this.stepIdx.set(0);
  }

  prev(): void {
    this.stepIdx.update((i) => Math.max(0, i - 1));
  }

  next(): void {
    const max = this.steps().length - 1;
    this.stepIdx.update((i) => (i >= max ? 0 : i + 1));
  }

  isVisited(node: string): boolean {
    return this.currentStep().visited.includes(node);
  }

  isActiveEdge(a: string, b: string): boolean {
    const ae = this.currentStep().activeEdge;
    if (!ae) return false;
    return (ae[0] === a && ae[1] === b) || (ae[0] === b && ae[1] === a);
  }
}
