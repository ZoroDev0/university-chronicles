import { Component, computed, input } from '@angular/core';

type Tone = 'ok' | 'warn' | 'bad' | 'info' | 'neutral';

const TONES: Record<string, Tone> = {
  READY: 'ok',
  COMPLETED: 'ok',
  UP: 'ok',
  VERIFIED: 'ok',
  VALIDATED: 'info',
  INSPECTED: 'info',
  QUEUED: 'warn',
  RUNNING: 'warn',
  STAGING: 'warn',
  VALIDATING: 'warn',
  DRAFT: 'neutral',
  ARCHIVED: 'neutral',
  FAILED: 'bad',
  INTERRUPTED: 'bad',
  DOWN: 'bad',
  OUT_OF_SERVICE: 'bad',
  UNKNOWN: 'neutral',
  ERROR: 'bad',
  WARNING: 'warn',
};

/** Status label with a reserved status tone; always text + dot, never colour alone. */
@Component({
  selector: 'app-status',
  standalone: true,
  template: `<span class="badge dot" [class]="'badge dot ' + toneClass()" [class.pulse]="live()">{{ label() || status() }}</span>`,
})
export class StatusBadgeComponent {
  readonly status = input.required<string>();
  readonly label = input<string | null>(null);

  protected readonly tone = computed<Tone>(() => TONES[this.status()?.toUpperCase()] ?? 'neutral');
  protected readonly toneClass = computed(() => (this.tone() === 'neutral' ? '' : this.tone()));
  protected readonly live = computed(() => ['QUEUED', 'RUNNING', 'VALIDATING'].includes(this.status()?.toUpperCase()));
}
