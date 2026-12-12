import { Injectable, computed, signal } from '@angular/core';

export type ApiConnectionState = 'unknown' | 'online' | 'offline';

/**
 * Tracks whether the backend is reachable, derived only from real request outcomes and
 * the actuator health probe. Never optimistic: the initial state is 'unknown'.
 */
@Injectable({ providedIn: 'root' })
export class ConnectionService {
  readonly state = signal<ApiConnectionState>('unknown');
  /** Raw actuator payload status, e.g. UP / DOWN / OUT_OF_SERVICE. */
  readonly healthStatus = signal<string | null>(null);
  /** Component statuses reported by /actuator/health (db, diskSpace, ping). */
  readonly healthComponents = signal<Record<string, string>>({});
  readonly lastCheckedAt = signal<Date | null>(null);
  readonly environmentTarget = signal<string | null>(null);

  readonly label = computed(() => {
    switch (this.state()) {
      case 'online':
        return this.healthStatus() && this.healthStatus() !== 'UP' ? `API ${this.healthStatus()}` : 'API online';
      case 'offline':
        return 'API unreachable';
      default:
        return 'Checking API';
    }
  });

  markReachable(): void {
    if (this.state() !== 'online') this.state.set('online');
  }

  markUnreachable(): void {
    this.state.set('offline');
    this.healthStatus.set(null);
    this.healthComponents.set({});
  }

  recordHealth(payload: { status?: string; components?: Record<string, { status?: string }> }): void {
    this.healthStatus.set(payload.status ?? null);
    const comps: Record<string, string> = {};
    for (const [k, v] of Object.entries(payload.components ?? {})) comps[k] = v?.status ?? 'UNKNOWN';
    this.healthComponents.set(comps);
    this.lastCheckedAt.set(new Date());
    this.state.set('online');
  }
}
