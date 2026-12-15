// Working Profile, Settings, and Sign Out modal controller for BinBot.
import '../styles/accountModals.css'
import { db } from '../../data/db.js'
import { store, bus } from '../../state/store.js'
import { avatar } from '../assets/icons.js'
import { COMMISSIONING_PHASES } from '../../core/fleetCoordinator.js'

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

export function mountAccountModals({ sim, binbotFleet, onSignOut }) {
  const backdrop = document.createElement('div')
  backdrop.className = 'bb-modal-backdrop'
  backdrop.hidden = true
  document.body.appendChild(backdrop)

  const toast = document.createElement('div')
  toast.className = 'bb-toast'
  document.body.appendChild(toast)

  let toastTimer = null
  let simSpeed = 1
  let notificationsEnabled = true

  function showToast(msg) {
    toast.textContent = msg
    toast.classList.add('is-visible')
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2600)
  }

  function closeModal() {
    backdrop.hidden = true
    backdrop.innerHTML = ''
  }

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal()
  })

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !backdrop.hidden) closeModal()
  })

  function openProfileModal() {
    const sites = db.sites()
    const siteOptions = sites
      .map(
        (s) =>
          `<option value="${s.id}" ${store.state.siteId === s.id ? 'selected' : ''}>${s.id} · ${esc(s.name)}</option>`,
      )
      .join('')

    backdrop.innerHTML = `
      <div class="bb-modal" role="dialog" aria-modal="true" aria-label="Operator Profile">
        <div class="bb-modal__head">
          <div>
            <div class="bb-modal__title">Operator Profile</div>
            <div class="bb-modal__sub">BinBot Fulfilment Control Tower · India Network</div>
          </div>
          <button class="bb-modal__close" type="button" data-close>✕</button>
        </div>
        <form class="bb-modal__body" id="bb-profile-form">
          <div class="bb-profile-hero">
            ${avatar(52)}
            <div>
              <div style="font-size:15px;font-weight:800">${esc(db.user.name)}</div>
              <div style="font-size:12px;color:#475569">${esc(db.user.email)}</div>
              <span class="bb-profile-badge">${esc(db.user.certification ?? 'ISO 3691-4 / SIL-2 Verified')}</span>
            </div>
          </div>

          <div class="bb-field">
            <label for="prof-name">Operator Name</label>
            <input id="prof-name" type="text" value="${esc(db.user.name)}" required />
          </div>

          <div class="bb-field">
            <label for="prof-role">Role</label>
            <input id="prof-role" type="text" value="${esc(db.user.role)}" required />
          </div>

          <div class="bb-field">
            <label for="prof-email">Work Email</label>
            <input id="prof-email" type="email" value="${esc(db.user.email)}" required />
          </div>

          <div class="bb-field">
            <label for="prof-hub">Active Fulfilment Hub</label>
            <select id="prof-hub">${siteOptions}</select>
          </div>

          <div style="font-size:11.5px;color:#64748b">
            Shift: <b>${esc(db.user.shift ?? 'Morning Shift (06:00 – 14:00 IST)')}</b>
          </div>
        </form>
        <div class="bb-modal__foot">
          <button class="bb-btn" type="button" data-close>Cancel</button>
          <button class="bb-btn bb-btn--primary" type="submit" form="bb-profile-form">Save Profile</button>
        </div>
      </div>
    `

    backdrop.hidden = false
    backdrop.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeModal))
    backdrop.querySelector('#bb-profile-form').addEventListener('submit', (e) => {
      e.preventDefault()
      db.user.name = backdrop.querySelector('#prof-name').value.trim() || 'Sasanka'
      db.user.role = backdrop.querySelector('#prof-role').value.trim() || 'Fulfilment Operations Lead'
      db.user.email = backdrop.querySelector('#prof-email').value.trim() || 'sasanka@binbot.in'
      const chosenSite = backdrop.querySelector('#prof-hub').value
      if (chosenSite && chosenSite !== store.state.siteId) {
        store.setSite(chosenSite)
      }
      bus.emit('user:updated', db.user)
      closeModal()
      showToast(`Profile updated for ${db.user.name}`)
    })
  }

  function openSettingsModal() {
    const snap = binbotFleet.getSnapshot()
    const speeds = [0.5, 1, 2, 4]
    const speedBtns = speeds
      .map(
        (sp) =>
          `<button type="button" class="bb-speed-btn ${simSpeed === sp ? 'is-active' : ''}" data-speed="${sp}">${sp}×</button>`,
      )
      .join('')

    const phaseOpts = COMMISSIONING_PHASES.map(
      (p, i) => `<option value="${i}" ${i === snap.phaseIndex ? 'selected' : ''}>${p.label}</option>`,
    ).join('')

    backdrop.innerHTML = `
      <div class="bb-modal" role="dialog" aria-modal="true" aria-label="Control Tower Settings">
        <div class="bb-modal__head">
          <div>
            <div class="bb-modal__title">BinBot Control Tower Settings</div>
            <div class="bb-modal__sub">Simulation, Safety SLA & Floor Controls</div>
          </div>
          <button class="bb-modal__close" type="button" data-close>✕</button>
        </div>
        <div class="bb-modal__body">
          <div class="bb-field">
            <label>3D Simulation Speed</label>
            <div class="bb-speed-group">${speedBtns}</div>
          </div>

          <div class="bb-field">
            <label for="set-phase">Commissioning Rollout Phase</label>
            <select id="set-phase">${phaseOpts}</select>
          </div>

          <div class="bb-field">
            <label for="set-latency">Onboard Safety Braking Latency Target</label>
            <select id="set-latency">
              <option value="68" ${snap.safetyCheck.latencyMs <= 70 ? 'selected' : ''}>68 ms — Nominal Design Target (352 mm stop)</option>
              <option value="75" ${snap.safetyCheck.latencyMs > 70 && snap.safetyCheck.latencyMs <= 80 ? 'selected' : ''}>75 ms — Operational SLA Ceiling (362.5 mm stop)</option>
              <option value="100" ${snap.safetyCheck.latencyMs > 80 && snap.safetyCheck.latencyMs <= 105 ? 'selected' : ''}>100 ms — Physical 400 mm Limit</option>
              <option value="120" ${snap.safetyCheck.latencyMs > 105 ? 'selected' : ''}>120 ms — Fault Injection (Triggers Safety Veto)</option>
            </select>
          </div>

          <label class="bb-toggle-row">
            <span>Floor Alert Notifications</span>
            <input type="checkbox" id="set-notifs" ${notificationsEnabled ? 'checked' : ''} />
          </label>

          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="bb-btn" id="set-reset-cam">Reset 3D Camera View</button>
            <button type="button" class="bb-btn" id="set-go-landing">Open Landing Page</button>
          </div>
        </div>
        <div class="bb-modal__foot">
          <button class="bb-btn bb-btn--primary" type="button" data-close>Done</button>
        </div>
      </div>
    `

    backdrop.hidden = false
    backdrop.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeModal))

    backdrop.querySelectorAll('[data-speed]').forEach((btn) => {
      btn.addEventListener('click', () => {
        simSpeed = Number(btn.dataset.speed)
        sim.setSpeed(simSpeed)
        backdrop.querySelectorAll('[data-speed]').forEach((b) => b.classList.toggle('is-active', b === btn))
        showToast(`Simulation speed set to ${simSpeed}×`)
      })
    })

    backdrop.querySelector('#set-phase').addEventListener('change', (e) => {
      const idx = Number(e.target.value)
      binbotFleet.applyPhase(idx)
      showToast(`Switched to ${COMMISSIONING_PHASES[idx].label}`)
    })

    backdrop.querySelector('#set-latency').addEventListener('change', (e) => {
      const ms = Number(e.target.value)
      const check = binbotFleet.setSafetyParams({ latencyMs: ms })
      showToast(
        check.pass
          ? `Safety latency set to ${ms} ms (${check.totalStoppingDistanceMm} mm stop)`
          : `Safety Veto triggered! ${check.totalStoppingDistanceMm} mm > 400 mm`,
      )
    })

    backdrop.querySelector('#set-notifs').addEventListener('change', (e) => {
      notificationsEnabled = e.target.checked
      showToast(notificationsEnabled ? 'Floor alerts enabled' : 'Floor alerts muted')
    })

    backdrop.querySelector('#set-reset-cam').addEventListener('click', () => {
      store.select(null)
      bus.emit('camera:cmd', { cmd: 'home' })
      closeModal()
      showToast('Camera reset to default view')
    })

    backdrop.querySelector('#set-go-landing').addEventListener('click', () => {
      closeModal()
      onSignOut?.({ signedOut: false })
    })
  }

  bus.on('ui:open-profile', openProfileModal)
  bus.on('ui:open-settings', openSettingsModal)
  bus.on('ui:signout', () => {
    closeModal()
    store.set({ menu: null })
    onSignOut?.({ signedOut: true })
  })

  return { showToast, openProfileModal, openSettingsModal, closeModal }
}
