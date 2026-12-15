// App bootstrap — wires the 3D scene, world, simulation, camera director, interaction and UI.
// Contracts for every module are in docs/SPEC.md.
import './ui/styles/styles.css'
import { createScene } from './scene/scene.js'
import { createWorld } from './scene/world.js'
import { createInteraction } from './scene/interaction.js'
import { createCameraDirector } from './scene/cameraDirector.js'
import { createSimulation } from './state/operationsSim.js'
import { createBinBotFleet } from './core/fleetCoordinator.js'
import { mountUI } from './ui/index.js'
import { mountLandingPage } from './ui/pages/landingPage.js'
import { mountAccountModals } from './ui/modals/accountModals.js'
import { store } from './state/store.js'
import { db } from './data/db.js'

const app = createScene(document.getElementById('viewport'))
const world = createWorld(app)
const sim = createSimulation(world)
const binbotFleet = createBinBotFleet()
const director = createCameraDirector(app, world)
const interaction = createInteraction(app, world)
const ui = mountUI(document.getElementById('ui'), { binbotFleet })

const landing = mountLandingPage({
  onEnter({ openPanel }) {
    app.start()
    if (openPanel) ui.binbotPanel?.open()
  },
})

const modals = mountAccountModals({
  sim,
  binbotFleet,
  onSignOut({ signedOut }) {
    app.stop()
    landing.show({ signedOut })
  },
})

app.onFrame((dt, elapsed) => {
  sim.update(dt, elapsed)
  binbotFleet.step(dt)
  ui.binbotPanel?.update(dt)
  world.update(dt, elapsed)
  interaction.update(dt, elapsed)
  director.update(dt, elapsed)
})

const params = new URLSearchParams(location.search)
applyDeepLink(params)
if (params.has('site') || params.has('select')) {
  landing.hide()
  app.start()
} else {
  app.stop()
  landing.show()
}

/** Shareable links: ?site=WH-04&select=truck:TRK-2205&tab=trucks */
function applyDeepLink(params) {
  const site = params.get('site')
  if (site && (site === 'ALL' || db.site(site))) store.setSite(site)
  const tab = params.get('tab')
  if (['docks', 'forklifts', 'trucks'].includes(tab)) store.set({ fleetTab: tab })
  const [type, id] = (params.get('select') ?? '').split(':')
  if (type && id && db.get(type, id)) store.select({ type, id })
}

// handy for debugging in the console
window.__binbot = { app, world, sim, binbotFleet, director, interaction, landing, modals }
