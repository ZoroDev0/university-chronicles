import { AfterViewInit, Component, ElementRef, computed, inject, output, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { WorkspaceStateService } from '../core/services/workspace-state.service';
import { NAV_GROUPS } from './nav';

interface Hit {
  kind: 'page' | 'dataset';
  label: string;
  sub: string;
  icon: string;
  run: () => void;
}

/**
 * Global search: jumps to workstation views and switches the active dataset. It searches
 * only what the client genuinely holds (navigation + loaded dataset context) — no fake results.
 */
@Component({
  selector: 'app-command-palette',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <div class="scrim cp-scrim" (mousedown)="onScrim($event)">
      <div class="cp" role="dialog" aria-modal="true" aria-label="Search views and datasets">
        <div class="cp-input">
          <lucide-icon name="search" [size]="16" />
          <input
            #q
            type="text"
            role="combobox"
            aria-controls="cp-list"
            [attr.aria-activedescendant]="hits().length ? 'cp-' + cursor() : null"
            aria-expanded="true"
            placeholder="Search views or datasets…"
            [value]="query()"
            (input)="onInput($event)"
            (keydown)="onKey($event)"
          />
          <span class="kbd">Esc</span>
        </div>
        <ul id="cp-list" role="listbox" class="cp-list">
          @for (h of hits(); track h.label + h.sub; let i = $index) {
            <li
              [id]="'cp-' + i"
              role="option"
              [attr.aria-selected]="i === cursor()"
              [class.on]="i === cursor()"
              (mousemove)="cursor.set(i)"
              (click)="choose(h)"
            >
              <lucide-icon [name]="h.icon" [size]="15" />
              <span class="cp-label">{{ h.label }}</span>
              <span class="cp-sub mono">{{ h.sub }}</span>
            </li>
          } @empty {
            <li class="cp-empty">No view or dataset matches “{{ query() }}”.</li>
          }
        </ul>
      </div>
    </div>
  `,
  styles: `
    .cp-scrim { align-items: flex-start; padding-top: 12vh; }
    .cp { width: min(600px, 100%); background: var(--surface-1); border: 1px solid var(--line-strong); border-radius: var(--r-3); box-shadow: var(--shadow-overlay); overflow: hidden; animation: rise-in var(--dur-2) var(--ease-out); }
    .cp-input { display: flex; align-items: center; gap: 10px; padding: 0 14px; border-bottom: 1px solid var(--line); color: var(--ink-3); }
    .cp-input input { flex: 1; height: 50px; border: 0; background: none; color: var(--ink); font: inherit; font-size: var(--fs-lg); outline: none; min-width: 0; }
    .cp-list { list-style: none; margin: 0; padding: 6px; max-height: 50vh; overflow-y: auto; }
    .cp-list li { display: flex; align-items: center; gap: 10px; padding: 9px 10px; border-radius: var(--r-2); cursor: pointer; color: var(--ink-2); }
    .cp-list li.on { background: var(--surface-3); color: var(--ink); }
    .cp-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .cp-sub { font-size: var(--fs-2xs); color: var(--ink-3); text-transform: uppercase; letter-spacing: 0.06em; }
    .cp-empty { color: var(--ink-3); cursor: default !important; font-size: var(--fs-sm); }
  `,
})
export class CommandPaletteComponent implements AfterViewInit {
  readonly closed = output<void>();
  private readonly router = inject(Router);
  private readonly state = inject(WorkspaceStateService);
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('q');

  readonly query = signal('');
  readonly cursor = signal(0);

  readonly hits = computed<Hit[]>(() => {
    const q = this.query().trim().toLowerCase();
    const pages: Hit[] = NAV_GROUPS.flatMap((g) =>
      g.items.map((it) => ({
        kind: 'page' as const,
        label: it.label,
        sub: g.label,
        icon: it.icon,
        haystack: `${it.label} ${g.label} ${it.keywords ?? ''}`.toLowerCase(),
        run: () => this.router.navigateByUrl(it.path),
      }))
    ).filter((h) => !q || h.haystack.includes(q));
    const datasets: Hit[] = this.state
      .datasets()
      .filter((d) => !q || d.name.toLowerCase().includes(q) || d.slug.toLowerCase().includes(q))
      .slice(0, 8)
      .map((d) => ({
        kind: 'dataset' as const,
        label: d.name,
        sub: d.id === this.state.activeDatasetId() ? 'active dataset' : `set active · ${d.status}`,
        icon: 'database',
        run: () => this.state.setActiveDatasetId(d.id),
      }));
    return [...pages, ...datasets].slice(0, 14);
  });

  ngAfterViewInit(): void {
    this.input().nativeElement.focus();
  }

  onInput(e: Event): void {
    this.query.set((e.target as HTMLInputElement).value);
    this.cursor.set(0);
  }

  onKey(e: KeyboardEvent): void {
    const n = this.hits().length;
    if (e.key === 'Escape') {
      this.closed.emit();
    } else if (e.key === 'ArrowDown' && n) {
      e.preventDefault();
      this.cursor.set((this.cursor() + 1) % n);
    } else if (e.key === 'ArrowUp' && n) {
      e.preventDefault();
      this.cursor.set((this.cursor() - 1 + n) % n);
    } else if (e.key === 'Enter' && n) {
      e.preventDefault();
      this.choose(this.hits()[this.cursor()]);
    }
  }

  choose(h: Hit): void {
    h.run();
    this.closed.emit();
  }

  onScrim(e: MouseEvent): void {
    if (e.target === e.currentTarget) this.closed.emit();
  }
}
