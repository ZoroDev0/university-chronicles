// The 3D world: city environment + one building per site + one mesh per live entity (trucks,
// forklifts, pallets, chargers, dock pick volumes). Meshes follow the db entities every frame.
// Contract: docs/SPEC.md §5. createWorld only relies on app.scene / app.camera / app.renderer.
import * as THREE from 'three'
import { db } from '../data/db.js'
import {
  SITE_IDS, VEHICLE_SCALE, FORKLIFT_SCALE, PALLET_SCALE, CHARGER_SCALE, PIN_SCALE, BAY,
  siteLayout, allLayouts, refineSiteDocks, applyInitialPoses, networkView,
} from '../data/layout.js'
import { C } from './palette.js'
import { createEnvironment } from './environment.js'
import { createWarehouse } from './models/warehouse.js'
import { createTruck } from './models/truck.js'
import { createForklift } from './models/forklift.js'
import { createPallet } from './models/pallet.js'
import { createCharger, createMapPin, createGlowDisc } from './models/props.js'
import { createHumanPicker, createBinBotRobot } from './models/actors.js'

// Flat pick slab over the bay: trucks / forklifts standing in the bay still win the raycast.
const DOCK_VOLUME = { width: BAY.w, height: 0.8 }
const MAX_WHEEL_STEP = 40                                     // metres; larger jumps are teleports
// A pallet riding on the forks keeps its world (toy) size: scale relative to the forklift and
// push it forward so the bigger load still clears the carriage.
const FORK_PALLET_SCALE = PALLET_SCALE / FORKLIFT_SCALE
const FORK_PALLET_Z = 0.5 * (FORK_PALLET_SCALE - 1)
const PALLET_LAYERS = { cardboard: 2, blue: 2, white: 1 }
const palletLayers = (kind) => PALLET_LAYERS[kind] ?? 2

export function createWorld(app) {
  const root = new THREE.Group()
  root.name = 'world'
  app.scene.add(root)

  const objects = { site: new Map(), dock: new Map(), truck: new Map(), forklift: new Map(), pallet: new Map(), charger: new Map() }
  const pickables = []
  const tag = (obj, type, id) => {
    obj.userData.ref = { type, id }
    objects[type].set(id, obj)
    pickables.push(obj)
    return obj
  }

  // ── buildings first: their real door anchors refine the dock poses ──────────────────────────
  const buildings = new THREE.Group()
  buildings.name = 'buildings'
  root.add(buildings)
  for (const siteId of SITE_IDS) {
    const L = siteLayout(siteId)
    const b = createWarehouse({ ...L.building })
    b.position.set(L.centre.x, 0, L.centre.z)
    b.rotation.y = L.rotY
    b.updateMatrixWorld(true)
    refineSiteDocks(siteId, worldAnchors(b))
    buildings.add(b)
    tag(b, 'site', siteId)
  }

  const layouts = allLayouts()
  const env = createEnvironment(layouts)
  root.add(env.root)
  applyInitialPoses(db)

  // ── entities ────────────────────────────────────────────────────────────────────────────────
  const entities = new THREE.Group()
  entities.name = 'entities'
  root.add(entities)
  const pallets = new THREE.Group()
  pallets.name = 'pallets'
  entities.add(pallets)
  const pins = new THREE.Group()
  pins.name = 'pins'
  entities.add(pins)

  for (const t of db.list('truck')) {
    const obj = createTruck({ carrier: t.carrier, reefer: !!t.reefer })
    obj.scale.setScalar(VEHICLE_SCALE)
    entities.add(tag(obj, 'truck', t.id))
  }

  for (const f of db.list('forklift')) {
    const obj = createForklift()
    obj.scale.setScalar(FORKLIFT_SCALE)
    obj.userData.generic = new Map()   // carryingKind → pallet shown on the forks
    entities.add(tag(obj, 'forklift', f.id))
  }

  const pinOf = new Map()
  db.list('pallet').forEach((p, i) => {
    const kind = db.sku(p.sku)?.kind ?? 'cardboard'
    const obj = createPallet({ kind, layers: palletLayers(kind), seed: i * 3 + 1 })
    obj.scale.setScalar(PALLET_SCALE)
    pallets.add(tag(obj, 'pallet', p.id))
    const pin = createMapPin({ color: C.blue, scale: PIN_SCALE })
    pin.userData.phase = i * 1.7
    pin.visible = false
    pins.add(pin)
    pinOf.set(p.id, pin)
  })

  const glows = new Map()
  for (const c of db.list('charger')) {
    const L = siteLayout(c.siteId)
    const cab = L.cabinets[c.id]
    const obj = createCharger()
    obj.scale.setScalar(CHARGER_SCALE)
    obj.position.set(cab.x, cab.y ?? 0, cab.z)
    obj.rotation.y = cab.heading
    entities.add(tag(obj, 'charger', c.id))
    const spot = L.chargers[c.id]
    const glow = createGlowDisc(1.9 * FORKLIFT_SCALE, C.chargerGlow, 0)
    glow.position.set(spot.x, (spot.y ?? 0) + 0.05, spot.z)
    glow.visible = false
    entities.add(glow)
    glows.set(c.id, glow)
  }

  // dock = flat pick slab from the door to the far end of the painted bay (frame 07 brackets)
  const volumeMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  for (const d of db.list('dock')) {
    const L = siteLayout(d.siteId)
    const a = L.dockAnchors[d.id], n = L.dockNormals[d.id], dock = L.docks[d.id]
    if (!a) continue
    const near = -0.6                                            // the door itself
    const far = Math.hypot(dock.x - a.x, dock.z - a.z) + BAY.l / 2 // outer end of the bay
    const vol = new THREE.Mesh(new THREE.BoxGeometry(DOCK_VOLUME.width, DOCK_VOLUME.height, far - near), volumeMat)
    vol.visible = false   // never drawn; raycasts and Box3.setFromObject still see it
    const mid = (near + far) / 2
    vol.position.set(a.x + n.x * mid, (dock.y ?? 0) + DOCK_VOLUME.height / 2, a.z + n.z * mid)
    vol.rotation.y = dock.heading
    vol.name = `dock-${d.id}`
    entities.add(tag(vol, 'dock', d.id))
  }

  // ── 3D Human Pickers & BinBot Robots with Obstacle-Avoidance Steering Brain ─────────────────
  const floorActors = new THREE.Group()
  floorActors.name = 'binbot_floor_actors'
  root.add(floorActors)

  const humanActors = []
  const robotActors = []
  const ACTOR_SCALE = FORKLIFT_SCALE * 0.85

  // Build per-site static obstacle list (building, decor pallet grids, containers, racks)
  const staticObsBySite = new Map()
  for (const siteId of SITE_IDS) {
    const L = siteLayout(siteId)
    const obs = []
    // Warehouse building OBB
    if (L.building) {
      obs.push({
        type: 'obb',
        x: L.centre.x,
        z: L.centre.z,
        hw: (L.building.width ?? 26) / 2 + 1.4,
        hd: (L.building.depth ?? 15) / 2 + 1.4,
        rotY: L.rotY ?? 0,
      })
    }
    // Static decor obstacles (pallet fields, containers, racks)
    for (const d of L.decor ?? []) {
      if (d.type === 'pallets') {
        const cols = d.cols ?? 1, rows = d.rows ?? 1, gap = d.gap ?? 2.8
        const hw = ((cols - 1) * gap) / 2 + 1.8
        const hd = ((rows - 1) * gap) / 2 + 1.8
        obs.push({ type: 'obb', x: d.x, z: d.z, hw, hd, rotY: d.heading ?? 0 })
      } else if (d.type === 'container') {
        obs.push({ type: 'obb', x: d.x, z: d.z, hw: 2.2, hd: 6.8, rotY: d.heading ?? 0 })
      } else if (d.type === 'rack') {
        obs.push({ type: 'obb', x: d.x, z: d.z, hw: (d.bays ?? 2) * 1.6 + 1.0, hd: 2.0, rotY: d.heading ?? 0 })
      }
    }
    // Charger cabinets
    for (const cab of Object.values(L.cabinets ?? {})) {
      obs.push({ type: 'circle', x: cab.x, z: cab.z, r: 2.0 })
    }
    staticObsBySite.set(siteId, obs)
  }

  function pointHitsObb(x, z, ox, oz, hw, hd, rotY) {
    const dx = x - ox, dz = z - oz
    const c = Math.cos(-rotY), s = Math.sin(-rotY)
    const lx = dx * c - dz * s
    const lz = dx * s + dz * c
    return Math.abs(lx) < hw && Math.abs(lz) < hd
  }

  function isPointBlocked(siteId, x, z, { pad = 0.6, ignorePallets = false } = {}) {
    // Static obstacles (buildings, decor pallet grids, containers, racks, chargers)
    for (const o of staticObsBySite.get(siteId) ?? []) {
      if (o.type === 'obb') {
        if (pointHitsObb(x, z, o.x, o.z, o.hw + pad, o.hd + pad, o.rotY)) return true
      } else if (Math.hypot(x - o.x, z - o.z) < o.r + pad) {
        return true
      }
    }
    // Live pallets on the floor
    if (!ignorePallets) {
      for (const p of db.list('pallet')) {
        if (p.siteId !== siteId || p.status === 'moving' || !p.position) continue
        if (Math.hypot(x - p.position.x, z - p.position.z) < 1.65 + pad) return true
      }
    }
    // Live trucks (full OBB + safety margin)
    for (const t of db.list('truck')) {
      if (t.siteId !== siteId || !t.position) continue
      const dx = x - t.position.x, dz = z - t.position.z
      if (dx * dx + dz * dz > 180) continue
      const h = t.heading ?? 0
      const ch = Math.cos(h), sh = Math.sin(h)
      const lx = dx * ch - dz * sh
      const lz = dx * sh + dz * ch
      if (Math.abs(lx) < 1.25 * VEHICLE_SCALE + 1.5 + pad && Math.abs(lz) < 5.25 * VEHICLE_SCALE + 1.6 + pad) {
        return true
      }
    }
    // Live forklifts
    for (const f of db.list('forklift')) {
      if (f.siteId !== siteId || !f.position) continue
      if (Math.hypot(x - f.position.x, z - f.position.z) < 2.6 + pad) return true
    }
    return false
  }

  // Spiral search to guarantee a spawn or waypoint is strictly on open concrete
  function findClearSpot(siteId, sx, sz) {
    if (!isPointBlocked(siteId, sx, sz, { pad: 0.5 })) return { x: sx, z: sz }
    for (let rad = 1.5; rad <= 16; rad += 1.5) {
      for (let a = 0; a < 12; a++) {
        const ang = (a / 12) * Math.PI * 2
        const cx = sx + Math.cos(ang) * rad
        const cz = sz + Math.sin(ang) * rad
        if (!isPointBlocked(siteId, cx, cz, { pad: 0.5 })) return { x: cx, z: cz }
      }
    }
    return { x: sx, z: sz }
  }

  // Local obstacle-avoidance steering: tries straight ahead, then fans ±30°, ±60°, ±95°
  const STEER_ANGLES = [0, 0.52, -0.52, 1.05, -1.05, 1.65, -1.65]
  function steerStep(siteId, x, z, targetX, targetZ, speed, dt) {
    const dx = targetX - x, dz = targetZ - z
    const dist = Math.hypot(dx, dz)
    if (dist < 0.01) return null
    const baseAng = Math.atan2(dx, dz)
    const step = Math.min(dist, dt * speed)
    const look = Math.min(dist, 2.3)

    for (const off of STEER_ANGLES) {
      const ang = baseAng + off
      const sx = Math.sin(ang), sz = Math.cos(ang)
      const lx = x + sx * look
      const lz = z + sz * look
      const nx = x + sx * step
      const nz = z + sz * step
      if (!isPointBlocked(siteId, lx, lz, { pad: 0.45 }) && !isPointBlocked(siteId, nx, nz, { pad: 0.35 })) {
        return { x: nx, z: nz, heading: ang }
      }
    }
    return null // Completely boxed in -> wait safely in place
  }

  for (const siteId of SITE_IDS) {
    const L = siteLayout(siteId)
    const dockIds = Object.keys(L.dockAnchors ?? {})
    const slotList = Object.values(L.slots ?? {})
    if (!dockIds.length || !slotList.length) continue

    const count = Math.min(2, dockIds.length, slotList.length)
    for (let i = 0; i < count; i++) {
      const dId = dockIds[i]
      const anchor = L.dockAnchors[dId]
      const norm = L.dockNormals[dId]
      const tx = -norm.z, tz = norm.x
      const slot = slotList[i]

      // Guaranteed clear dock-side handoff zone (between door & open apron)
      const dockPt = findClearSpot(siteId, anchor.x + norm.x * 3.8 + tx * (i === 0 ? 3.2 : -3.2), anchor.z + norm.z * 3.8 + tz * (i === 0 ? 3.2 : -3.2))
      // Guaranteed clear staging handoff zone beside pallet slot
      const pickPt = findClearSpot(siteId, slot.x + norm.x * 3.5, slot.z + norm.z * 3.5)
      // Guaranteed clear human picker station 4 m away from pickPt
      const shelfPt = findClearSpot(siteId, pickPt.x + tx * 4.5, pickPt.z + tz * 4.5)

      const botMesh = createBinBotRobot({ carryingPod: false })
      botMesh.scale.setScalar(ACTOR_SCALE)
      floorActors.add(botMesh)
      robotActors.push({
        siteId,
        mesh: botMesh,
        x: dockPt.x,
        z: dockPt.z,
        heading: Math.atan2(pickPt.x - dockPt.x, pickPt.z - dockPt.z),
        dockPt,
        pickPt,
        phase: i === 0 ? 'LIFTING' : 'TO_DOCK',
        timer: 1.4,
        speed: 2.3 + i * 0.2,
        halted: false,
      })

      const humMesh = createHumanPicker({ vestTone: i === 0 ? 'yellow' : 'orange' })
      humMesh.scale.setScalar(ACTOR_SCALE)
      floorActors.add(humMesh)
      humanActors.push({
        siteId,
        mesh: humMesh,
        x: shelfPt.x,
        z: shelfPt.z,
        heading: Math.atan2(pickPt.x - shelfPt.x, pickPt.z - shelfPt.z),
        pickPt,
        shelfPt,
        phase: 'TO_ROBOT',
        timer: 0,
        walkPhase: i * 1.9,
        speed: 1.45,
      })
    }
  }

  // ── per-frame sync ──────────────────────────────────────────────────────────────────────────
  const last = new Map()   // entity id → last synced {x, z}

  function syncVehicle(obj, e) {
    const prev = last.get(e.id)
    const x = e.position.x, z = e.position.z
    if (prev) {
      const dx = x - prev.x, dz = z - prev.z
      const moved = dx * Math.sin(e.heading) + dz * Math.cos(e.heading)   // signed: reversing spins back
      if (Math.abs(moved) > 1e-5 && Math.hypot(dx, dz) < MAX_WHEEL_STEP) {
        for (const w of obj.userData.wheels ?? []) w.rotation.x += moved / ((w.userData.radius ?? 0.45) * obj.scale.x)
      }
      prev.x = x
      prev.z = z
    } else last.set(e.id, { x, z })
    obj.position.set(x, e.position.y ?? 0, z)
    obj.rotation.y = e.heading ?? 0
  }

  function syncForklift(obj, f) {
    syncVehicle(obj, f)
    const h = f.forkHeight ?? 0.15
    if (obj.userData.forkHeight !== h) obj.userData.setForkHeight?.(h)
    // generic load on the forks (no real pallet entity)
    const kind = !f.carryingPalletId && f.carryingKind ? f.carryingKind : null
    for (const [k, p] of obj.userData.generic) p.visible = k === kind
    if (kind && !obj.userData.generic.has(kind)) {
      const p = createPallet({ kind, layers: palletLayers(kind), seed: obj.id % 6 })
      p.scale.setScalar(FORK_PALLET_SCALE)
      p.position.z = FORK_PALLET_Z
      obj.userData.forkAnchor.add(p)
      obj.userData.generic.set(kind, p)
    }
  }

  const _p = new THREE.Vector3()
  function syncPallet(obj, p, carrierId) {
    const show = p.status !== 'loaded'
    if (obj.visible !== show) {
      obj.visible = show
      const i = pickables.indexOf(obj)
      if (!show && i >= 0) pickables.splice(i, 1)
      else if (show && i < 0) pickables.push(obj)
    }
    const carrier = carrierId && objects.forklift.get(carrierId)
    if (carrier) {
      const anchor = carrier.userData.forkAnchor
      if (obj.parent !== anchor) {
        anchor.add(obj)   // the forklift's scale applies on top
        obj.position.set(0, 0, FORK_PALLET_Z)
        obj.rotation.set(0, 0, 0)
        obj.scale.setScalar(FORK_PALLET_SCALE)
      }
    } else {
      if (obj.parent !== pallets) {
        pallets.add(obj)
        obj.scale.setScalar(PALLET_SCALE)
      }
      obj.position.set(p.position.x, p.position.y ?? 0, p.position.z)
      obj.rotation.set(0, p.heading ?? 0, 0)
    }
  }

  function syncPin(pin, palletObj, p, elapsed) {
    pin.visible = !!p.pinned && palletObj.visible
    if (!pin.visible) return
    palletObj.getWorldPosition(_p)
    pin.position.set(_p.x, _p.y + (palletObj.userData.height ?? 1) * PALLET_SCALE + 0.3, _p.z)
    const head = pin.userData.head
    if (head) head.position.y = 0.18 + Math.sin(elapsed * 2.4 + pin.userData.phase) * 0.16
  }

  function update(dt = 0, elapsed = 0) {
    for (const t of db.list('truck')) syncVehicle(objects.truck.get(t.id), t)

    const carried = new Map()
    for (const f of db.list('forklift')) {
      syncForklift(objects.forklift.get(f.id), f)
      if (f.carryingPalletId) carried.set(f.carryingPalletId, f.id)
    }
    root.updateMatrixWorld()   // fork anchors must be current before pins read world positions

    for (const p of db.list('pallet')) {
      const obj = objects.pallet.get(p.id)
      syncPallet(obj, p, p.carriedBy ?? carried.get(p.id))
      syncPin(pinOf.get(p.id), obj, p, elapsed)
    }

    for (const c of db.list('charger')) {
      const glow = glows.get(c.id)
      const fl = c.forkliftId ? db.get('forklift', c.forkliftId) : null
      const charging = c.status === 'charging' || (fl?.status === 'charging' && fl.chargerId === c.id)
      glow.visible = charging
      const led = objects.charger.get(c.id).userData.led
      if (charging) {
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.2 + c.id.length)
        glow.material.opacity = 0.28 + 0.3 * pulse
        if (led) led.material.emissiveIntensity = 0.9 + 1.2 * pulse
      } else if (led) led.material.emissiveIntensity = 1.4
    }

    // Animate 3D Human Pickers using obstacle-avoidance steering brain
    for (const h of humanActors) {
      let moving = false
      if (h.phase === 'PICKING' || h.phase === 'STOWING') {
        h.timer -= dt
        h.mesh.userData.setCarrying?.(h.phase === 'PICKING')
        if (h.timer <= 0) {
          h.phase = h.phase === 'PICKING' ? 'TO_SHELF' : 'TO_ROBOT'
        }
      } else {
        const target = h.phase === 'TO_ROBOT' ? h.pickPt : h.shelfPt
        const dist = Math.hypot(target.x - h.x, target.z - h.z)
        h.mesh.userData.setCarrying?.(h.phase === 'TO_SHELF')
        if (dist < 0.85) {
          h.phase = h.phase === 'TO_ROBOT' ? 'PICKING' : 'STOWING'
          h.timer = 1.6
        } else {
          const next = steerStep(h.siteId, h.x, h.z, target.x, target.z, h.speed, dt)
          if (next) {
            h.x = next.x
            h.z = next.z
            h.heading = next.heading
            h.walkPhase += dt * h.speed * 4.5
            moving = true
          }
        }
      }
      h.mesh.position.set(h.x, 0, h.z)
      h.mesh.rotation.y = h.heading
      h.mesh.userData.animateWalk?.(h.walkPhase, moving)
    }

    // Animate 3D BinBot Robots using obstacle-avoidance steering + 400 mm Human Safety Halt
    for (const r of robotActors) {
      r.mesh.userData.spinLidar?.(dt)

      if (r.phase === 'LIFTING' || r.phase === 'DELIVERING') {
        r.timer -= dt
        const progress = Math.max(0, Math.min(1, 1 - r.timer / 1.8))
        if (r.phase === 'LIFTING') r.mesh.userData.setPodState?.(true, progress)
        else r.mesh.userData.setPodState?.(progress < 0.85, 1 - progress)
        r.mesh.userData.setSafetyState?.(false)
        if (r.timer <= 0) r.phase = r.phase === 'LIFTING' ? 'TO_PICK' : 'TO_DOCK'
      } else {
        const target = r.phase === 'TO_DOCK' ? r.dockPt : r.pickPt
        const carrying = r.phase === 'TO_PICK'
        r.mesh.userData.setPodState?.(carrying, carrying ? 1 : 0)

        const dx = target.x - r.x, dz = target.z - r.z
        const dist = Math.hypot(dx, dz)

        if (dist < 0.95) {
          r.phase = r.phase === 'TO_DOCK' ? 'LIFTING' : 'DELIVERING'
          r.timer = 1.8
          r.halted = false
          r.mesh.userData.setSafetyState?.(false)
        } else {
          const dirX = dx / dist, dirZ = dz / dist

          // Hard Safety Rule: Halt immediately (RED halo) if any Human Picker is within 3.6 m ahead
          let humanNear = false
          for (const h of humanActors) {
            if (h.siteId !== r.siteId) continue
            const hDist = Math.hypot(h.x - r.x, h.z - r.z)
            const dot = (h.x - r.x) * dirX + (h.z - r.z) * dirZ
            if (hDist < 3.6 && dot > -0.25) {
              humanNear = true
              break
            }
          }

          if (humanNear) {
            if (!r.halted) { r.halted = true; r.mesh.userData.setSafetyState?.(true) }
          } else {
            const next = steerStep(r.siteId, r.x, r.z, target.x, target.z, r.speed, dt)
            if (next) {
              if (r.halted) { r.halted = false; r.mesh.userData.setSafetyState?.(false) }
              r.x = next.x
              r.z = next.z
              r.heading = next.heading
            } else {
              // Blocked by truck/forklift -> brake & show RED safety halo until clear
              if (!r.halted) { r.halted = true; r.mesh.userData.setSafetyState?.(true) }
            }
          }
        }
      }

      r.mesh.position.set(r.x, 0, r.z)
      r.mesh.rotation.y = r.heading
    }

    env.update(dt, elapsed)
  }

  // ── queries ─────────────────────────────────────────────────────────────────────────────────
  const getObject = (type, id) => objects[type]?.get(id) ?? null

  function getEntityPosition(type, id, out = new THREE.Vector3()) {
    const obj = getObject(type, id)
    if (!obj) return out.set(0, 0, 0)
    if (type === 'site') {
      const L = siteLayout(id)
      return out.set(L.centre.x, 0, L.centre.z)
    }
    obj.getWorldPosition(out)
    if (type === 'dock') out.y = 0
    return out
  }

  function getEntityBox(type, id, out = new THREE.Box3()) {
    const obj = getObject(type, id)
    if (!obj) return out.makeEmpty()
    if (type === 'site' && obj.userData.extents) {
      obj.updateWorldMatrix(true, false)
      return out.copy(obj.userData.extents).applyMatrix4(obj.matrixWorld)
    }
    obj.updateWorldMatrix(true, true)
    return out.setFromObject(obj)
  }

  const getSiteView = (siteId) => {
    const v = siteLayout(siteId).view
    return { target: { ...v.target }, distance: v.distance, azimuth: v.azimuth, polar: v.polar }
  }
  const getNetworkView = () => networkView()

  update(0, 0)

  return { root, pickables, getObject, getEntityPosition, getEntityBox, getSiteView, getNetworkView, update }
}

/** Door anchors of a placed building in world space ({ position:{x,z}, normal:{x,z} }). */
function worldAnchors(building) {
  const out = {}
  const p = new THREE.Vector3(), n = new THREE.Vector3()
  for (const [id, a] of Object.entries(building.userData.doorAnchors ?? {})) {
    p.copy(a.position).applyMatrix4(building.matrixWorld)
    n.copy(a.normal).transformDirection(building.matrixWorld)
    out[id] = { position: { x: p.x, z: p.z }, normal: { x: n.x, z: n.z } }
  }
  return out
}
