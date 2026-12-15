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

  // ── 3D Human Pickers & BinBot Robots (Truck-Style Smooth Polyline Motion Model) ─────────────
  // Uses the exact same smooth arc-length polyline follower + damped yaw + braking model
  // as the trucks in operationsSim.js -> ZERO vibration, ZERO stuck oscillation!
  const floorActors = new THREE.Group()
  floorActors.name = 'binbot_floor_actors'
  root.add(floorActors)

  const humanActors = []
  const robotActors = []
  const ACTOR_SCALE = FORKLIFT_SCALE * 0.85

  function wrapAng(a) {
    while (a > Math.PI) a -= Math.PI * 2
    while (a < -Math.PI) a += Math.PI * 2
    return a
  }

  function buildPolyline(pts) {
    const cum = [0]
    for (let i = 1; i < pts.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z))
    }
    return { pts, cum, len: cum[cum.length - 1] }
  }

  function samplePolyline(poly, s, reverse = false) {
    const cl = Math.max(0, Math.min(poly.len, s))
    let i = 0
    while (i < poly.cum.length - 2 && poly.cum[i + 1] < cl) i++
    const segLen = Math.max(1e-4, poly.cum[i + 1] - poly.cum[i])
    const t = (cl - poly.cum[i]) / segLen
    const a = poly.pts[i], b = poly.pts[i + 1]
    const x = a.x + (b.x - a.x) * t
    const z = a.z + (b.z - a.z) * t
    const dx = reverse ? a.x - b.x : b.x - a.x
    const dz = reverse ? a.z - b.z : b.z - a.z
    return { x, z, heading: Math.atan2(dx, dz) }
  }

  // Check if a point ahead is inside any live truck OBB or too close to a forklift
  function isVehicleAhead(siteId, x, z, pad = 1.6) {
    for (const t of db.list('truck')) {
      if (t.siteId !== siteId || !t.position) continue
      const dx = x - t.position.x, dz = z - t.position.z
      if (dx * dx + dz * dz > 190) continue
      const h = t.heading ?? 0
      const ch = Math.cos(h), sh = Math.sin(h)
      const lx = dx * ch - dz * sh
      const lz = dx * sh + dz * ch
      if (Math.abs(lx) < 1.25 * VEHICLE_SCALE + pad && Math.abs(lz) < 5.25 * VEHICLE_SCALE + pad) {
        return true
      }
    }
    for (const f of db.list('forklift')) {
      if (f.siteId !== siteId || !f.position) continue
      if (Math.hypot(x - f.position.x, z - f.position.z) < 2.5) return true
    }
    return false
  }

  // Build clean, open-apron L-corridor polylines for every Indian hub (outside truck bays & pallet stacks)
  for (const siteId of SITE_IDS) {
    const L = siteLayout(siteId)
    const dockIds = Object.keys(L.dockAnchors ?? {})
    if (!dockIds.length) continue

    // Average dock anchor & outward normal
    let ax = 0, az = 0, nx = 0, nz = 0
    for (const id of dockIds) {
      ax += L.dockAnchors[id].x
      az += L.dockAnchors[id].z
      nx += L.dockNormals[id].x
      nz += L.dockNormals[id].z
    }
    ax /= dockIds.length
    az /= dockIds.length
    const nLen = Math.hypot(nx, nz) || 1
    nx /= nLen
    nz /= nLen
    const tx = -nz
    const tz = nx

    // Open concrete loading corridors around EVERY warehouse (WH-01..WH-05):
    // 4 active BinBot AMRs + 4 busy Human Pickers per hub (40 active 3D actors pan-India!)
    const farOut = 21.5
    const midOut = 18.2
    const innerOut = 15.0
    const flankR = (L.building?.width ?? 26) * 0.42 + 4.8
    const flankL = (L.building?.width ?? 26) * 0.42 + 4.8

    // 4 distinct non-overlapping BinBot loading/unloading corridors per warehouse
    const botPaths = [
      buildPolyline([
        { x: ax + nx * 2.8 + tx * flankR, z: az + nz * 2.8 + tz * flankR },
        { x: ax + nx * farOut + tx * flankR, z: az + nz * farOut + tz * flankR },
        { x: ax + nx * farOut + tx * 3.0, z: az + nz * farOut + tz * 3.0 },
      ]),
      buildPolyline([
        { x: ax + nx * 2.8 - tx * flankL, z: az + nz * 2.8 - tz * flankL },
        { x: ax + nx * midOut - tx * flankL, z: az + nz * midOut - tz * flankL },
        { x: ax + nx * midOut - tx * 3.0, z: az + nz * midOut - tz * 3.0 },
      ]),
      buildPolyline([
        { x: ax + nx * 4.5 + tx * (flankR + 3.2), z: az + nz * 4.5 + tz * (flankR + 3.2) },
        { x: ax + nx * (farOut + 3.0) + tx * (flankR + 3.2), z: az + nz * (farOut + 3.0) + tz * (flankR + 3.2) },
        { x: ax + nx * (farOut + 3.0) - tx * 1.5, z: az + nz * (farOut + 3.0) - tz * 1.5 },
      ]),
      buildPolyline([
        { x: ax + nx * 4.5 - tx * (flankL + 3.2), z: az + nz * 4.5 - tz * (flankL + 3.2) },
        { x: ax + nx * innerOut - tx * (flankL + 3.2), z: az + nz * innerOut - tz * (flankL + 3.2) },
        { x: ax + nx * innerOut - tx * 8.5, z: az + nz * innerOut - tz * 8.5 },
      ]),
    ]

    botPaths.forEach((poly, i) => {
      const botMesh = createBinBotRobot({ carryingPod: i % 2 === 0 })
      botMesh.scale.setScalar(ACTOR_SCALE)
      floorActors.add(botMesh)
      const startS = (poly.len * ((i * 0.27) % 0.9))
      const p0 = samplePolyline(poly, startS, i % 2 === 1)
      robotActors.push({
        siteId,
        mesh: botMesh,
        poly,
        s: startS,
        dir: i % 2 === 0 ? 1 : -1,
        phase: 'MOVING',
        timer: 0,
        maxSpeed: 4.2 + (i % 3) * 0.35, // Brisk active AMR speed!
        curSpeed: 3.0,
        heading: p0.heading,
        x: p0.x,
        z: p0.z,
        halted: false,
      })
    })

    // 4 hard-working Human Pickers per warehouse actively shuttling picked parcels
    // across the pick stations & walkways (fast 0.55s handoffs, zero laziness!)
    const humanPaths = [
      buildPolyline([
        { x: ax + nx * (farOut + 4.2) + tx * 7.5, z: az + nz * (farOut + 4.2) + tz * 7.5 },
        { x: ax + nx * (farOut - 2.2) + tx * 7.5, z: az + nz * (farOut - 2.2) + tz * 7.5 },
      ]),
      buildPolyline([
        { x: ax + nx * (midOut + 3.4) - tx * 6.5, z: az + nz * (midOut + 3.4) - tz * 6.5 },
        { x: ax + nx * (midOut - 2.4) - tx * 6.5, z: az + nz * (midOut - 2.4) - tz * 6.5 },
      ]),
      buildPolyline([
        { x: ax + nx * (farOut + 3.6) + tx * 1.5, z: az + nz * (farOut + 3.6) + tz * 1.5 },
        { x: ax + nx * (farOut + 3.6) + tx * 11.5, z: az + nz * (farOut + 3.6) + tz * 11.5 },
      ]),
      buildPolyline([
        { x: ax + nx * (innerOut + 1.2) - tx * 11.0, z: az + nz * (innerOut + 1.2) - tz * 11.0 },
        { x: ax + nx * (innerOut + 1.2) - tx * 3.5, z: az + nz * (innerOut + 1.2) - tz * 3.5 },
      ]),
    ]

    humanPaths.forEach((poly, i) => {
      const humMesh = createHumanPicker({ vestTone: i % 2 === 0 ? 'yellow' : 'orange' })
      humMesh.scale.setScalar(ACTOR_SCALE)
      floorActors.add(humMesh)
      const startS = (poly.len * ((i * 0.31) % 0.85))
      const p0 = samplePolyline(poly, startS, i % 2 === 1)
      humanActors.push({
        siteId,
        mesh: humMesh,
        poly,
        s: startS,
        dir: i % 2 === 0 ? 1 : -1,
        phase: 'WALKING',
        timer: 0,
        maxSpeed: 2.25 + (i % 2) * 0.25, // Brisk active picker walking pace!
        curSpeed: 1.8,
        heading: p0.heading,
        walkPhase: i * 1.4,
        x: p0.x,
        z: p0.z,
      })
    })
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

    // Animate 3D Human Pickers smoothly along polylines (truck-style damped motion, ZERO jitter!)
    for (const h of humanActors) {
      if (h.phase === 'PAUSED') {
        h.timer -= dt
        h.curSpeed = Math.max(0, h.curSpeed - dt * 6)
        if (h.timer <= 0) {
          h.dir *= -1
          h.phase = 'WALKING'
        }
      } else {
        const ahead = samplePolyline(h.poly, h.s + h.dir * 2.0, h.dir < 0)
        const blocked = isVehicleAhead(h.siteId, ahead.x, ahead.z, 1.8)
        const targetSpeed = blocked ? 0 : h.maxSpeed
        h.curSpeed += (targetSpeed - h.curSpeed) * Math.min(1, dt * 6)
        h.s += h.curSpeed * dt * h.dir
        if (h.s >= h.poly.len) {
          h.s = h.poly.len
          h.phase = 'PAUSED'
          h.timer = 0.55
        } else if (h.s <= 0) {
          h.s = 0
          h.phase = 'PAUSED'
          h.timer = 0.55
        }
      }

      const pose = samplePolyline(h.poly, h.s, h.dir < 0)
      h.x = pose.x
      h.z = pose.z
      const dAng = wrapAng(pose.heading - h.heading)
      h.heading += Math.sign(dAng) * Math.min(Math.abs(dAng), dt * 5.5)
      h.mesh.position.set(h.x, 0, h.z)
      h.mesh.rotation.y = h.heading
      h.mesh.userData.setCarrying?.(h.dir < 0)
      if (h.curSpeed > 0.15) h.walkPhase += dt * h.curSpeed * 4.5
      h.mesh.userData.animateWalk?.(h.walkPhase, h.curSpeed > 0.15)
    }

    // Animate 3D BinBot Robots smoothly along polylines (identical motion smoothness to trucks!)
    for (const r of robotActors) {
      r.mesh.userData.spinLidar?.(dt)

      if (r.phase === 'LIFTING' || r.phase === 'DELIVERING') {
        r.timer -= dt
        r.curSpeed = 0
        const progress = Math.max(0, Math.min(1, 1 - r.timer / 0.75))
        if (r.phase === 'LIFTING') r.mesh.userData.setPodState?.(true, progress)
        else r.mesh.userData.setPodState?.(progress < 0.85, 1 - progress)
        r.mesh.userData.setSafetyState?.(false)
        if (r.timer <= 0) {
          r.dir = r.phase === 'LIFTING' ? 1 : -1
          r.phase = 'MOVING'
        }
      } else {
        const carrying = r.dir > 0
        r.mesh.userData.setPodState?.(carrying, carrying ? 1 : 0)

        const ahead = samplePolyline(r.poly, r.s + r.dir * 2.5, r.dir < 0)
        const fwdX = Math.sin(r.heading), fwdZ = Math.cos(r.heading)

        // Check 400 mm Human Safety Zone + live trucks/forklifts ahead
        let safetyHalt = isVehicleAhead(r.siteId, ahead.x, ahead.z, 1.8)
        if (!safetyHalt) {
          for (const h of humanActors) {
            if (h.siteId !== r.siteId) continue
            const hDist = Math.hypot(h.x - r.x, h.z - r.z)
            const dot = (h.x - r.x) * fwdX + (h.z - r.z) * fwdZ
            if (hDist < 4.2 && dot > 0) {
              safetyHalt = true
              break
            }
          }
        }

        if (safetyHalt !== r.halted) {
          r.halted = safetyHalt
          r.mesh.userData.setSafetyState?.(r.halted)
        }

        // Smooth acceleration & emergency braking (4.5 m/s² style deceleration)
        const targetSpeed = r.halted ? 0 : r.maxSpeed
        const rate = r.halted ? 12.0 : 4.5
        r.curSpeed += (targetSpeed - r.curSpeed) * Math.min(1, dt * rate)
        if (r.halted && r.curSpeed < 0.05) r.curSpeed = 0

        r.s += r.curSpeed * dt * r.dir
        if (r.s >= r.poly.len) {
          r.s = r.poly.len
          r.phase = 'DELIVERING'
          r.timer = 0.75
          r.halted = false
          r.mesh.userData.setSafetyState?.(false)
        } else if (r.s <= 0) {
          r.s = 0
          r.phase = 'LIFTING'
          r.timer = 0.75
          r.halted = false
          r.mesh.userData.setSafetyState?.(false)
        }
      }

      const pose = samplePolyline(r.poly, r.s, r.dir < 0)
      r.x = pose.x
      r.z = pose.z
      const dAng = wrapAng(pose.heading - r.heading)
      r.heading += Math.sign(dAng) * Math.min(Math.abs(dAng), dt * 5.0)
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
