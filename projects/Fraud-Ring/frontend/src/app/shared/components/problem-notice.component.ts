import { Component, input } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { ApiProblemError } from '../../core/models/api.models';

/** Inline rendering of a backend problem inside a form or dialog (status, detail, field errors, request id). */
@Component({
  selector: 'app-problem',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    @if (error(); as e) {
      <div class="notice bad" role="alert">
        <lucide-icon name="alert-triangle" [size]="15" />
        <div class="pn-body">
          <strong>{{ e.title }}@if (e.status) { <span class="mono pn-status">HTTP {{ e.status }}</span> }</strong>
          @if (e.detail && e.detail !== e.title) { <p>{{ e.detail }}</p> }
          @if (e.fieldErrors?.length) {
            <ul class="pn-fields">
              @for (f of e.fieldErrors; track f.field + f.message) {
                <li><span class="mono">{{ f.field }}</span> — {{ f.message }}</li>
              }
            </ul>
          }
          @if (e.requestId) { <span class="mono faint pn-req">request {{ e.requestId }}</span> }
        </div>
      </div>
    }
  `,
  styles: `
    .pn-body { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
    .pn-body p { margin: 0; }
    .pn-status { margin-left: 8px; font-weight: 400; font-size: var(--fs-2xs); opacity: 0.8; }
    .pn-fields { margin: 2px 0 0; padding-left: 16px; }
    .pn-req { font-size: var(--fs-2xs); }
  `,
})
export class ProblemNoticeComponent {
  readonly error = input<ApiProblemError | null>(null);
}
