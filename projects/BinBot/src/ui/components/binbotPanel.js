// BinBot (Case Study No. 22) Interactive Control Panel mounted into WareTrack 3D.
import '../styles/binbotPanel.css'
import { COMMISSIONING_PHASES } from '../../core/fleetCoordinator.js'
import { compareBinBotCocomo } from '../../core/cocomo.js'
import { runStateTransitionTestSuite } from '../../core/robotStateMachine.js'
import { runHumanCrossingSimSuite } from '../../core/safetyMonitor.js'

export function mountBinBotPanel(root, fleet) {
  let isOpen = false
  let activeTab = 'fleet' // 'fleet' | 'safety' | 'fsm' | 'cocomo'
  let fsmSuiteResult = runStateTransitionTestSuite()
  let simSuiteResult = runHumanCrossingSimSuite()
  const cocomoData = compareBinBotCocomo(38)

  root.innerHTML = `
    <div style="display:flex; justify-content:flex-start; align-items:center; gap:8px;">
      <button class="bb-fab" type="button" id="bb-toggle">
        <span class="bb-fab__dot" id="bb-fab-dot"></span>
        <span>BinBot · CS-22</span>
      </button>
      <div class="bb-legend" title="3D Floor Actor Legend">
        <span><i class="bb-ldot bb-ldot--human"></i>Human Picker</span>
        <span><i class="bb-ldot bb-ldot--bot"></i>BinBot AMR</span>
        <span><i class="bb-ldot bb-ldot--halt"></i>400mm Halt</span>
      </div>
    </div>
    <div class="bb-drawer" id="bb-drawer" hidden>
      <div class="bb-head">
        <div>
          <div class="bb-head__title">BinBot — Robotic Fulfilment Control</div>
          <div class="bb-head__sub">Case Study 22 · 120 Robots · 200 Pickers · 900 Picks/hr · 400 mm Safety</div>
        </div>
        <button class="bb-close" type="button" id="bb-close" aria-label="Close">✕</button>
      </div>
      <div class="bb-tabs" role="tablist">
        <button class="bb-tab bb-tab--active" data-tab="fleet">Fleet & Locks</button>
        <button class="bb-tab" data-tab="safety">Safety 400mm</button>
        <button class="bb-tab" data-tab="fsm">FSM Tests (64)</button>
        <button class="bb-tab" data-tab="cocomo">COCOMO 38K</button>
      </div>
      <div class="bb-body" id="bb-body"></div>
    </div>
  `

  const toggleBtn = root.querySelector('#bb-toggle')
  const fabDot = root.querySelector('#bb-fab-dot')
  const drawer = root.querySelector('#bb-drawer')
  const closeBtn = root.querySelector('#bb-close')
  const body = root.querySelector('#bb-body')
  const tabBtns = [...root.querySelectorAll('.bb-tab')]

  function setOpen(next) {
    isOpen = next
    drawer.hidden = !isOpen
    if (isOpen) render()
  }

  toggleBtn.addEventListener('click', () => setOpen(!isOpen))
  closeBtn.addEventListener('click', () => setOpen(false))
  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.tab
      tabBtns.forEach((b) => b.classList.toggle('bb-tab--active', b === btn))
      render()
    })
  })

  function renderFleet(snap) {
    const vetoBadge = snap.safetyVetoActive
      ? '<span class="bb-badge bb-badge--crit">VETO ACTIVE — HALTED</span>'
      : '<span class="bb-badge bb-badge--ok">SAFETY CLEARED</span>'

    const phaseOptions = COMMISSIONING_PHASES.map(
      (p, i) => `<option value="${i}" ${i === snap.phaseIndex ? 'selected' : ''}>${p.label}</option>`,
    ).join('')

    const stateOrder = ['Idle', 'Assigned', 'Moving', 'Lifting', 'Transporting', 'Delivering', 'Fault', 'Recovery']
    const statesHtml = stateOrder
      .map(
        (st) => `
        <div class="bb-state-pill ${st === 'Fault' && snap.stateCounts[st] > 0 ? 'bb-state-pill--fault' : ''}">
          <b>${snap.stateCounts[st]}</b>
          <span>${st}</span>
        </div>`,
      )
      .join('')

    const segsHtml = snap.locks.segments
      .map(
        (s) => `
        <div class="bb-seg bb-seg--${s.status}" title="${s.id} (${s.aisle}) · ${s.status}${s.owner ? ` by ${s.owner}` : ''}">
          ${s.id.replace('SEG-', 'S')}
        </div>`,
      )
      .join('')

    const logsHtml = snap.eventLog
      .slice(0, 6)
      .map((e) => `<div class="bb-log__item bb-log__${e.severity}">[${e.time}] ${e.text}</div>`)
      .join('')

    body.innerHTML = `
      <div class="bb-grid-2">
        <div class="bb-card">
          <div class="bb-card__label">Throughput vs Target</div>
          <div class="bb-card__val">${snap.effectivePicksPerHour} <span style="font-size:12px;font-weight:600;color:#64748b">/ 900 picks/hr</span></div>
          <div class="bb-card__sub">${snap.activeRobots} robots · ${snap.activePickers} pickers</div>
        </div>
        <div class="bb-card">
          <div class="bb-card__label">Safety Officer Gate</div>
          <div style="margin-top:4px">${vetoBadge}</div>
          <div class="bb-card__sub">Stop: ${snap.safetyCheck.totalStoppingDistanceMm} mm / 400 mm</div>
        </div>
      </div>

      <div class="bb-section-title">Phased Commissioning Stage</div>
      <select class="bb-select" id="bb-phase-select">${phaseOptions}</select>

      <div class="bb-row">
        <button class="bb-btn bb-btn--danger" id="bb-inject-fault">Inject Mid-Task Fault</button>
        <button class="bb-btn bb-btn--ok" id="bb-recover-fault">Recover Faulted -> Idle</button>
      </div>

      <div class="bb-section-title">Robot State Distribution (Active: ${snap.activeRobots})</div>
      <div class="bb-states">${statesHtml}</div>

      <div class="bb-section-title">Aisle-Segment Locks (Total-Order · Free ${snap.locks.free} · Locked ${snap.locks.locked} · Quarantined ${snap.locks.quarantined})</div>
      <div class="bb-segs">${segsHtml}</div>

      <div class="bb-section-title">Floor Telemetry & Fault Log</div>
      <div class="bb-log">${logsHtml || '<div>No events yet.</div>'}</div>
    `

    body.querySelector('#bb-phase-select').addEventListener('change', (e) => {
      fleet.applyPhase(Number(e.target.value))
      render()
    })
    body.querySelector('#bb-inject-fault').addEventListener('click', () => {
      fleet.injectMidTaskFault()
      render()
    })
    body.querySelector('#bb-recover-fault').addEventListener('click', () => {
      fleet.recoverFaultedRobots()
      render()
    })
  }

  function renderSafety(snap) {
    const sc = snap.safetyCheck
    const badge = sc.pass
      ? '<span class="bb-badge bb-badge--ok">PASS (&le; 400 mm)</span>'
      : '<span class="bb-badge bb-badge--crit">FAIL — SAFETY VETO</span>'

    const suiteRows = simSuiteResult.results
      .map(
        (r) => `
        <tr>
          <td><b>${r.id}</b></td>
          <td>${r.latencyMs} ms / ${r.decelMps2} m/s²</td>
          <td>${r.totalStoppingDistanceMm} mm</td>
          <td>${r.pass ? '<span class="bb-badge bb-badge--ok">STOP</span>' : '<span class="bb-badge bb-badge--crit">VETO</span>'}</td>
        </tr>`,
      )
      .join('')

    body.innerHTML = `
      <div class="bb-card" style="margin-bottom:10px">
        <div class="bb-card__label">Live Human-Crossing Verification (v = ${sc.speedMps} m/s)</div>
        <div class="bb-card__val">${sc.totalStoppingDistanceMm} mm ${badge}</div>
        <div class="bb-card__sub">
          Reaction: <b>${sc.reactionDistanceMm} mm</b> + Braking: <b>${sc.brakingDistanceMm} mm</b> · Margin: <b>${sc.marginMm} mm</b>
        </div>
      </div>

      <label class="bb-section-title" style="display:block">Detection-to-Brake Latency: <b id="bb-lat-val">${sc.latencyMs} ms</b> (Target &le; 75 ms · Ceiling 100 ms)</label>
      <input class="bb-slider" id="bb-lat-slider" type="range" min="30" max="150" step="1" value="${sc.latencyMs}" />

      <label class="bb-section-title" style="display:block">Emergency Deceleration: <b id="bb-dec-val">${sc.decelMps2} m/s²</b> (Nominal 4.5 · Degraded 4.0)</label>
      <input class="bb-slider" id="bb-dec-slider" type="range" min="3.0" max="5.5" step="0.1" value="${sc.decelMps2}" />

      <div class="bb-section-title">Simulation Test Suite (${simSuiteResult.passed}/${simSuiteResult.total} Verified)</div>
      <table class="bb-table">
        <thead><tr><th>Case</th><th>Params</th><th>Stop Dist</th><th>Outcome</th></tr></thead>
        <tbody>${suiteRows}</tbody>
      </table>
    `

    const latSlider = body.querySelector('#bb-lat-slider')
    const decSlider = body.querySelector('#bb-dec-slider')
    const onChange = () => {
      fleet.setSafetyParams({
        latencyMs: Number(latSlider.value),
        decelMps2: Number(decSlider.value),
      })
      render()
    }
    latSlider.addEventListener('input', onChange)
    decSlider.addEventListener('input', onChange)
  }

  function renderFsm() {
    const r = fsmSuiteResult
    const sampleInvalid = r.results.filter((x) => !x.expectedValid).slice(0, 8)
    const rows = sampleInvalid
      .map(
        (tc) => `
        <tr>
          <td><b>${tc.id}</b></td>
          <td>${tc.from} &rarr; ${tc.to}</td>
          <td><span class="bb-badge bb-badge--warn">REJECTED</span></td>
          <td><span class="bb-badge bb-badge--ok">${tc.pass ? 'PASS' : 'FAIL'}</span></td>
        </tr>`,
      )
      .join('')

    body.innerHTML = `
      <div class="bb-grid-2">
        <div class="bb-card">
          <div class="bb-card__label">Full 8×8 Matrix</div>
          <div class="bb-card__val">${r.passed} / ${r.total} PASS</div>
          <div class="bb-card__sub">${r.validCount} Valid · ${r.invalidCount} Invalid</div>
        </div>
        <div class="bb-card">
          <div class="bb-card__label">Suite Status</div>
          <div style="margin-top:6px"><span class="bb-badge bb-badge--ok">${r.allPassed ? 'ALL 64 PASSED' : 'FAILURES'}</span></div>
          <div class="bb-card__sub">State preserved on reject</div>
        </div>
      </div>

      <div class="bb-row">
        <button class="bb-btn bb-btn--primary" id="bb-rerun-fsm">Re-run All 64 Transitions</button>
      </div>

      <div class="bb-section-title">Sample Invalid Transition Guards (Showing 8 of ${r.invalidCount})</div>
      <table class="bb-table">
        <thead><tr><th>ID</th><th>Attempted</th><th>Expected</th><th>Result</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    `

    body.querySelector('#bb-rerun-fsm').addEventListener('click', () => {
      fsmSuiteResult = runStateTransitionTestSuite()
      render()
    })
  }

  function renderCocomo() {
    const s = cocomoData.semiDetached
    const e = cocomoData.embedded

    body.innerHTML = `
      <div class="bb-card" style="margin-bottom:10px; border-color:#93c5fd; background:#eff6ff">
        <div class="bb-card__label">Defended Mode Recommendation (38 KLOC)</div>
        <div class="bb-card__val" style="color:#1d4ed8">Embedded Mode</div>
        <div class="bb-card__sub">${cocomoData.rationale}</div>
      </div>

      <table class="bb-table">
        <thead><tr><th>Metric</th><th>Semi-Detached</th><th>Embedded (Rec.)</th></tr></thead>
        <tbody>
          <tr><td>Effort (E)</td><td>${s.effortPM} PM</td><td><b>${e.effortPM} PM</b> (+${cocomoData.effortDeltaPct}%)</td></tr>
          <tr><td>Duration (D)</td><td>${s.durationMonths} mo</td><td><b>${e.durationMonths} mo</b></td></tr>
          <tr><td>Avg Staffing (P)</td><td>${s.avgStaffing} (~${s.recommendedHeadcount})</td><td><b>${e.avgStaffing} (~${e.recommendedHeadcount})</b></td></tr>
          <tr><td>Productivity</td><td>${s.productivityKlocPerPM} KLOC/PM</td><td><b>${e.productivityKlocPerPM} KLOC/PM</b></td></tr>
        </tbody>
      </table>
    `
  }

  function render() {
    const snap = fleet.getSnapshot()
    fabDot.classList.toggle('bb-fab__dot--veto', snap.safetyVetoActive)
    if (!isOpen) return
    if (activeTab === 'fleet') renderFleet(snap)
    else if (activeTab === 'safety') renderSafety(snap)
    else if (activeTab === 'fsm') renderFsm()
    else if (activeTab === 'cocomo') renderCocomo()
  }

  let accum = 0
  return {
    update(dt) {
      accum += dt
      if (accum >= 0.5) {
        accum = 0
        if (isOpen && activeTab === 'fleet') render()
        else {
          const snap = fleet.getSnapshot()
          fabDot.classList.toggle('bb-fab__dot--veto', snap.safetyVetoActive)
        }
      }
    },
    open: () => setOpen(true),
  }
}
