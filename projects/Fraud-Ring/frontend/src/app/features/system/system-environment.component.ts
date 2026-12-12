import { Component, computed, inject, signal } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { environment } from '../../../environments/environment';
import { ApiProblemError, HealthResponse, SystemEnvironmentInfo } from '../../core/models/api.models';
import { ApiClientService } from '../../core/services/api-client.service';
import { ConnectionService } from '../../core/services/connection.service';
import { fmtBytes, fmtDateTime, fmtInt } from '../../core/util/format';
import { requestState } from '../../core/util/request-state';
import { EpistemicNoticeComponent } from '../../shared/components/epistemic-notice.component';
import { StatePanelComponent } from '../../shared/components/state-panel.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-system-environment',
  standalone: true,
  imports: [LucideAngularModule, StatePanelComponent, StatusBadgeComponent, EpistemicNoticeComponent],
  template: `
    <div class="page">
      <header class="page-head">
        <div>
          <div class="context-line"><span class="label">System</span></div>
          <h1 class="page-title">System status</h1>
          <p class="page-lede">Live health of the API and its database as reported by Spring Boot Actuator, and the runtime environment benchmarks are recorded against.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" (click)="probe()" [disabled]="probing()">
            @if (probing()) { <span class="spinner"></span> } @else { <lucide-icon name="refresh-cw" [size]="14" /> }
            Re-check now
          </button>
        </div>
      </header>

      <section class="metrics" aria-label="Health">
        <div class="metric">
          <span class="label">API</span>
          <span class="metric-value" [class.ok]="conn.state() === 'online'" [class.bad]="conn.state() === 'offline'">{{ conn.state() === 'online' ? 'Reachable' : conn.state() === 'offline' ? 'Unreachable' : 'Checking…' }}</span>
          <span class="metric-note mono">{{ apiBase }}</span>
        </div>
        <div class="metric">
          <span class="label">Overall health</span>
          <span class="metric-value">@if (conn.healthStatus(); as s) { <app-status [status]="s" /> } @else { — }</span>
          <span class="metric-note mono">{{ actuatorBase }}/health</span>
        </div>
        <div class="metric">
          <span class="label">Round trip</span>
          <span class="metric-value">{{ latencyMs() !== null ? latencyMs() + ' ms' : '—' }}</span>
          <span class="metric-note">last manual check</span>
        </div>
        <div class="metric">
          <span class="label">Last checked</span>
          <span class="metric-value small-value">{{ conn.lastCheckedAt() ? fmtDateTime(conn.lastCheckedAt()!.toISOString()) : '—' }}</span>
          <span class="metric-note">auto-refreshes every 30 s while visible</span>
        </div>
      </section>

      @if (probeError(); as e) {
        <div class="notice bad" role="alert"><lucide-icon name="alert-triangle" [size]="15" />
          <span><strong>{{ e.title }}</strong> — {{ e.detail }} @if (e.unreachable) { Start the API (see docs/development/local-development.md) and check the dev-server proxy. }</span>
        </div>
      }

      <div class="split">
        <section class="panel">
          <div class="panel-head"><h2><lucide-icon name="activity" [size]="15" /> Health components</h2></div>
          @if (componentRows().length) {
            <ul class="components" role="list">
              @for (c of componentRows(); track c.name) {
                <li><span class="mono">{{ c.name }}</span><app-status [status]="c.status" /></li>
              }
            </ul>
          } @else {
            <app-state-panel mode="empty" icon="activity" title="No component details" description="The health endpoint did not report components." />
          }
        </section>

        <section class="panel">
          <div class="panel-head"><h2><lucide-icon name="server" [size]="15" /> Runtime</h2></div>
          @if (env.error(); as err) {
            <app-state-panel mode="error" [error]="err" (retry)="loadEnv()" />
          } @else if (env.data(); as e) {
            <dl class="spec panel-body">
              <dt>Environment target</dt><dd class="mono">{{ e.environmentTarget }}</dd>
              <dt>Operating system</dt><dd class="mono">{{ e.osName }} {{ e.osVersion }} ({{ e.osArch }})</dd>
              <dt>Processors</dt><dd class="mono">{{ e.availableProcessors }}</dd>
              <dt>Physical memory</dt><dd class="mono">{{ fmtBytes(e.totalPhysicalRamBytes) }}</dd>
              <dt>JVM max heap</dt><dd class="mono">{{ fmtBytes(e.jvmMaxHeapBytes) }}</dd>
              <dt>Java</dt><dd class="mono">{{ e.javaVersion }} · {{ e.javaVendor }}</dd>
              <dt>JVM</dt><dd class="mono">{{ e.jvmName }}</dd>
              <dt>JVM arguments</dt><dd class="mono break small">{{ e.jvmArguments.length ? e.jvmArguments.join(' ') : 'none' }}</dd>
              <dt>Spring Boot</dt><dd class="mono">{{ e.springBootVersion }}</dd>
              <dt>Database</dt><dd class="mono break">{{ e.postgresVersion }}</dd>
              <dt>Allocation tracking</dt><dd>{{ e.threadAllocatedBytesSupported ? 'Per-thread allocated bytes supported' : 'Not supported — memory is estimated' }}</dd>
            </dl>
          } @else {
            <app-state-panel mode="loading" skeleton="block" [minHeight]="280" />
          }
        </section>
      </div>

      @if (env.data(); as e) {
        <section class="panel">
          <div class="panel-head"><h2><lucide-icon name="gauge" [size]="15" /> Operational limits</h2></div>
          <dl class="spec cols panel-body">
            <dt>Benchmark workers</dt><dd class="mono">{{ e.benchmarkWorkerConcurrency }}</dd>
            <dt>Max queued benchmarks</dt><dd class="mono">{{ e.benchmarkMaxQueuedJobs }}</dd>
            <dt>Explorer max vertices</dt><dd class="mono">{{ fmtInt(e.explorerHardMaxNodes) }}</dd>
            <dt>Explorer max edges</dt><dd class="mono">{{ fmtInt(e.explorerHardMaxEdges) }}</dd>
          </dl>
        </section>
        <app-epistemic-notice [text]="e.epistemicNotice" />
      }
    </div>
  `,
  styles: `
    .ok { color: var(--ok); }
    .bad { color: var(--bad); }
    .small-value { font-size: var(--fs-lg) !important; padding-top: 6px; }
    .components { list-style: none; margin: 0; padding: 0; }
    .components li { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 10px var(--sp-4); border-bottom: 1px solid var(--line-faint); }
    .components li:last-child { border-bottom: 0; }
  `,
})
export class SystemEnvironmentComponent {
  private readonly api = inject(ApiClientService);
  readonly conn = inject(ConnectionService);

  readonly apiBase = environment.apiBaseUrl;
  readonly actuatorBase = environment.actuatorBaseUrl;
  readonly fmtBytes = fmtBytes;
  readonly fmtInt = fmtInt;
  readonly fmtDateTime = fmtDateTime;

  readonly env = requestState<SystemEnvironmentInfo>();
  readonly probing = signal(false);
  readonly latencyMs = signal<number | null>(null);
  readonly probeError = signal<ApiProblemError | null>(null);
  readonly componentRows = computed(() =>
    Object.entries(this.conn.healthComponents()).map(([name, status]) => ({ name, status })).sort((a, b) => a.name.localeCompare(b.name))
  );

  constructor() {
    this.loadEnv();
    this.probe();
  }

  loadEnv(): void {
    this.env.load(this.api.getSystemEnvironment());
  }

  probe(): void {
    if (this.probing()) return;
    this.probing.set(true);
    this.probeError.set(null);
    const start = performance.now();
    this.api.getHealth().subscribe({
      next: (h: HealthResponse) => {
        this.latencyMs.set(Math.round(performance.now() - start));
        this.conn.recordHealth(h);
        this.probing.set(false);
        if (this.env.error()) this.loadEnv();
      },
      error: (err: ApiProblemError) => {
        this.probing.set(false);
        if (err.raw && typeof err.raw['status'] === 'string') {
          // Answered with 503: API up, a component (usually the database) is down.
          this.latencyMs.set(Math.round(performance.now() - start));
          this.conn.recordHealth(err.raw as { status: string });
        } else {
          this.latencyMs.set(null);
        }
        this.probeError.set(err);
      },
    });
  }
}
