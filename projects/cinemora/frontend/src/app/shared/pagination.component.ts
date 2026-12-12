import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { IconComponent } from './icon.component';

/** Numbered pagination (0-based pages) with ellipses for long ranges. */
@Component({
  selector: 'app-pagination',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (totalPages() > 1) {
      <nav class="pagination" aria-label="Pagination">
        <button type="button" [disabled]="page() === 0" (click)="pageChange.emit(page() - 1)" aria-label="Previous page">
          <app-icon name="chevron-left" [size]="18" />
        </button>
        @for (p of pages(); track $index) {
          @if (p === -1) {
            <span class="gap">…</span>
          } @else {
            <button type="button" [class.active]="p === page()" (click)="pageChange.emit(p)"
                    [attr.aria-current]="p === page() ? 'page' : null">{{ p + 1 }}</button>
          }
        }
        <button type="button" [disabled]="page() >= totalPages() - 1" (click)="pageChange.emit(page() + 1)" aria-label="Next page">
          <app-icon name="chevron-right" [size]="18" />
        </button>
      </nav>
    }
  `,
  styles: `.gap { color: var(--text-dim); padding: 0 4px; }`,
})
export class PaginationComponent {
  readonly page = input.required<number>();
  readonly totalPages = input.required<number>();
  readonly pageChange = output<number>();

  protected readonly pages = computed(() => pageWindow(this.page(), this.totalPages()));
}

/** e.g. (5, 12) -> [0, -1, 4, 5, 6, -1, 11] where -1 marks an ellipsis. */
export function pageWindow(current: number, total: number): number[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i);
  const set = new Set([0, total - 1, current - 1, current, current + 1].filter((p) => p >= 0 && p < total));
  const sorted = [...set].sort((a, b) => a - b);
  const out: number[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push(-1);
    out.push(p);
  });
  return out;
}
