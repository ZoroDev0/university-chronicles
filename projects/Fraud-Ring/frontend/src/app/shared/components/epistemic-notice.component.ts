import { Component, input } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

/** The product's standing interpretation boundary: connectivity is a structural signal, not evidence of guilt. */
@Component({
  selector: 'app-epistemic-notice',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <aside class="notice accent" role="note" aria-label="Interpretation boundary">
      <lucide-icon name="shield-alert" [size]="15" [strokeWidth]="1.6" style="flex-shrink:0;margin-top:2px;color:var(--accent)" />
      <div><strong>Interpretation boundary.</strong> {{ text() }}</div>
    </aside>
  `,
})
export class EpistemicNoticeComponent {
  readonly text = input(
    'Connected components describe structural relationships in the data. They are an investigative signal for domain review — never proof of fraud, intent or guilt.'
  );
}
