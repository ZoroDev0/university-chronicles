import { Component, computed, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

/** Server-side pagination footer driven by the backend PageMeta (0-based page numbers). */
@Component({
  selector: 'app-pager',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <div class="pager">
      <span class="mono pager-range">
        @if (total() > 0) {
          {{ from() }}–{{ to() }} of {{ total() }}
        } @else {
          0 results
        }
      </span>
      <div class="row">
        <button type="button" class="btn btn-sm btn-icon" aria-label="Previous page" [disabled]="page() <= 0 || disabled()" (click)="pageChange.emit(page() - 1)">
          <lucide-icon name="chevron-left" [size]="14" />
        </button>
        <span class="mono pager-page">{{ totalPages() === 0 ? 0 : page() + 1 }} / {{ totalPages() }}</span>
        <button type="button" class="btn btn-sm btn-icon" aria-label="Next page" [disabled]="page() >= totalPages() - 1 || disabled()" (click)="pageChange.emit(page() + 1)">
          <lucide-icon name="chevron-right" [size]="14" />
        </button>
      </div>
    </div>
  `,
  styles: `
    .pager { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 10px 16px; border-top: 1px solid var(--line); flex-wrap: wrap; }
    .pager-range, .pager-page { font-size: var(--fs-xs); color: var(--ink-3); }
  `,
})
export class PagerComponent {
  readonly page = input(0);
  readonly size = input(25);
  readonly total = input(0);
  readonly totalPages = input(0);
  readonly disabled = input(false);
  readonly pageChange = output<number>();

  protected readonly from = computed(() => this.page() * this.size() + 1);
  protected readonly to = computed(() => Math.min(this.total(), (this.page() + 1) * this.size()));
}
