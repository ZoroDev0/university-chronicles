import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { environment } from '../../../environments/environment';
import { ToastService } from '../../core/services/toast.service';
import { WorkspaceStateService } from '../../core/services/workspace-state.service';

interface AttributionEntry {
  name: string;
  publisher: string;
  semantics: string;
  licence: string;
  status: string;
  citation: string;
}

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  template: `
    <div class="page">
      <header class="page-head">
        <div>
          <div class="context-line"><span class="label">System</span></div>
          <h1 class="page-title">Settings</h1>
          <p class="page-lede">Display and accessibility preferences stored in this browser, the API endpoints this build talks to, and the licensing status of public research datasets.</p>
        </div>
        <div class="page-actions">
          <a routerLink="/" class="btn"><lucide-icon name="external-link" [size]="14" /> Public landing page</a>
        </div>
      </header>

      <div class="split">
        <section class="panel">
          <div class="panel-head"><h2><lucide-icon name="settings" [size]="15" /> Interface</h2><span class="spacer"></span><span class="badge">saved in this browser</span></div>
          <div class="panel-body prefs">
            <div class="pref">
              <div>
                <div class="pref-title">Theme</div>
                <div class="pref-desc">Obsidian dark is the primary investigation theme; archival light is tuned for print and bright rooms.</div>
              </div>
              <div class="segmented" role="radiogroup" aria-label="Theme">
                <button type="button" role="radio" [attr.aria-checked]="state.theme() === 'dark'" [class.active]="state.theme() === 'dark'" (click)="state.setTheme('dark')"><lucide-icon name="moon" [size]="13" /> Dark</button>
                <button type="button" role="radio" [attr.aria-checked]="state.theme() === 'light'" [class.active]="state.theme() === 'light'" (click)="state.setTheme('light')"><lucide-icon name="sun" [size]="13" /> Light</button>
              </div>
            </div>
            <div class="pref">
              <div>
                <div class="pref-title">Reduce motion</div>
                <div class="pref-desc">
                  Turns off route transitions, chart and graph animation and landing-page motion.
                  @if (state.systemReducedMotion()) { <strong>Your operating system already requests reduced motion, so motion stays reduced.</strong> }
                </div>
              </div>
              <label class="switch">
                <input type="checkbox" role="switch" [checked]="state.reducedMotionPreference()" (change)="toggleReducedMotion()" aria-label="Reduce motion" />
                <span class="track"><span class="thumb"></span></span>
              </label>
            </div>
            <div class="pref">
              <div>
                <div class="pref-title">Sidebar</div>
                <div class="pref-desc">Collapse the navigation to icons on wide screens.</div>
              </div>
              <label class="switch">
                <input type="checkbox" role="switch" [checked]="state.sidebarCollapsed()" (change)="state.sidebarCollapsed.set(!state.sidebarCollapsed())" aria-label="Collapse sidebar" />
                <span class="track"><span class="thumb"></span></span>
              </label>
            </div>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head"><h2><lucide-icon name="server" [size]="15" /> API endpoints</h2></div>
          <div class="panel-body stack">
            <dl class="spec">
              <dt>REST API base</dt><dd class="mono">{{ apiBaseUrl }}</dd>
              <dt>Actuator base</dt><dd class="mono">{{ actuatorBaseUrl }}</dd>
            </dl>
            <p class="hint">In development these relative paths are proxied by the Angular dev server to the API (see proxy.conf.json). A deployed build can override them through <code class="mono">window.__FRAUDRING_ENV__</code>.</p>
            <a routerLink="/app/system" class="btn btn-sm self-start"><lucide-icon name="activity" [size]="13" /> System status</a>
          </div>
        </section>
      </div>

      <section class="panel">
        <div class="panel-head"><h2><lucide-icon name="shield-check" [size]="15" /> Public dataset licensing</h2></div>
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th scope="col">Dataset</th><th scope="col">Semantics</th><th scope="col">Licence</th><th scope="col">Status</th><th scope="col" class="hide-md">Citation</th></tr></thead>
            <tbody>
              @for (a of attributions; track a.name) {
                <tr>
                  <td><span class="cell-title">{{ a.name }}</span><span class="cell-sub">{{ a.publisher }}</span></td>
                  <td class="sem">{{ a.semantics }}</td>
                  <td class="mono small">{{ a.licence }}</td>
                  <td><span class="badge" [class.ok]="a.status === 'Direct Import'" [class.warn]="a.status.startsWith('Held')">{{ a.status }}</span></td>
                  <td class="hide-md muted small">{{ a.citation }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `,
  styles: `
    .prefs { display: flex; flex-direction: column; gap: 0; padding: 0; }
    .pref { display: flex; justify-content: space-between; align-items: center; gap: var(--sp-5); padding: var(--sp-4) var(--sp-5); border-bottom: 1px solid var(--line-faint); }
    .pref:last-child { border-bottom: 0; }
    .pref-title { color: var(--ink); font-weight: 500; }
    .pref-desc { color: var(--ink-3); font-size: var(--fs-sm); margin-top: 2px; max-width: 52ch; }
    .self-start { align-self: flex-start; }
    .sem { max-width: 360px; font-size: var(--fs-sm); color: var(--ink-2); }
    .switch { position: relative; display: inline-flex; flex-shrink: 0; cursor: pointer; }
    .switch input { position: absolute; opacity: 0; inset: 0; margin: 0; cursor: pointer; }
    .track { width: 38px; height: 22px; border-radius: 11px; background: var(--surface-3); border: 1px solid var(--line-strong); display: inline-flex; align-items: center; padding: 2px; transition: background var(--dur-1); }
    .thumb { width: 16px; height: 16px; border-radius: 50%; background: var(--ink-3); transition: transform var(--dur-1) var(--ease-out), background var(--dur-1); }
    .switch input:checked + .track { background: var(--accent-wash); border-color: var(--accent-line); }
    .switch input:checked + .track .thumb { transform: translateX(16px); background: var(--accent); }
    .switch input:focus-visible + .track { outline: 2px solid var(--focus-ring); outline-offset: 2px; }
  `,
})
export class SettingsComponent {
  private readonly toast = inject(ToastService);
  readonly state = inject(WorkspaceStateService);
  readonly apiBaseUrl = environment.apiBaseUrl;
  readonly actuatorBaseUrl = environment.actuatorBaseUrl;

  readonly attributions: AttributionEntry[] = [
    {
      name: 'SNAP Bitcoin OTC & Bitcoin Alpha',
      publisher: 'Stanford SNAP (Kumar et al.)',
      semantics: 'Signed directed Bitcoin trader trust network (not bank accounts); undirected projection explicit.',
      licence: 'Academic Citation',
      status: 'Direct Import',
      citation: 'Kumar et al., IEEE ICDM 2016 / WWW 2018',
    },
    {
      name: 'Elliptic Bitcoin Transaction Graph',
      publisher: 'Elliptic / MIT-IBM Watson AI Lab',
      semantics: 'Directed Bitcoin payment-flow transactions with temporal steps (not bank accounts).',
      licence: 'CC BY-NC-ND 4.0',
      status: 'User Local Import Only',
      citation: 'Weber et al., Anti-Money Laundering in Bitcoin, KDD Workshop 2019',
    },
    {
      name: 'PaySim Mobile Money Simulator',
      publisher: 'Edgar Alonso Lopez-Rojas (BTH)',
      semantics: 'Simulated mobile-money transfer ledger projected to account-transfer edges.',
      licence: 'CC BY-SA 4.0',
      status: 'User Local Import Only',
      citation: 'Lopez-Rojas et al., EMSS 2016',
    },
    {
      name: 'IBM Transactions for Anti-Money Laundering (AML)',
      publisher: 'IBM Research',
      semantics: 'Synthetic multi-bank laundering transaction graph (HI-Small / LI-Small).',
      licence: 'CDLA-Sharing-1.0',
      status: 'User Local Import Only',
      citation: 'Altman et al., NeurIPS 2023',
    },
    {
      name: 'Mendeley 44mf2jwkxc Financial Fraud Dataset',
      publisher: 'Mendeley Data Contributors',
      semantics: 'Cloudflare-gated download; schema unverified pending manual file inspection.',
      licence: 'CC-BY-4.0',
      status: 'Held (Manual Inspection Required)',
      citation: 'DOI: 10.17632/44mf2jwkxc',
    },
  ];

  toggleReducedMotion(): void {
    const next = !this.state.reducedMotionPreference();
    this.state.setReducedMotion(next);
    this.toast.show('info', 'Motion preference saved', next ? 'Reduced motion on.' : 'Reduced motion off.', 2500);
  }
}
