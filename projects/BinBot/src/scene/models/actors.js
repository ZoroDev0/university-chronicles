// Distinct 3D procedural actors for BinBot (Case Study No. 22):
//   1. createHumanPicker() — Upright human worker in high-vis safety vest, hard hat,
//      animated swinging arms/legs, holding a pick parcel.
//   2. createBinBotRobot() — Low-profile electric-blue AMR drive unit with spinning cyan
//      LiDAR dome, hydraulic lift carrying a multi-tier shelf pod, and a live 400 mm
//      Safety Halo floor ring (GREEN when clear, RED + BRAKED when a human crosses!).
import * as THREE from 'three'

// Shared materials for 60 FPS performance across all 5 Indian hubs
const MAT = {
  skin: new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.7 }),
  vestYellow: new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 }),
  vestOrange: new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 }),
  stripe: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.3 }),
  pants: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }),
  boots: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 }),
  helmet: new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.3 }),
  parcel: new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.75 }),

  // BinBot Robot materials (distinct electric blue + dark metallic chassis + cyan LiDAR)
  botBody: new THREE.MeshStandardMaterial({ color: 0x2f5bea, roughness: 0.3, metalness: 0.35 }),
  botDark: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.5 }),
  botWheel: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }),
  lidar: new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.4, roughness: 0.2 }),
  podFrame: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.4 }),
  podShelf: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 }),
  binBlue: new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.5 }),
  binCyan: new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.5 }),
  binAmber: new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 }),
}

/**
 * Creates an upright animated 3D Human Picker in high-visibility safety gear.
 * Returns a THREE.Group with `userData.animateWalk(phase)` for smooth leg/arm swing.
 */
export function createHumanPicker({ vestTone = 'yellow' } = {}) {
  const g = new THREE.Group()
  g.name = 'human_picker'
  const vestMat = vestTone === 'orange' ? MAT.vestOrange : MAT.vestYellow

  // Legs (pivoted at hip y = 0.85)
  const legGeo = new THREE.BoxGeometry(0.18, 0.78, 0.2)
  const bootGeo = new THREE.BoxGeometry(0.2, 0.14, 0.28)

  const leftLeg = new THREE.Group()
  leftLeg.position.set(-0.13, 0.82, 0)
  const llMesh = new THREE.Mesh(legGeo, MAT.pants)
  llMesh.position.y = -0.39
  llMesh.castShadow = true
  const lbMesh = new THREE.Mesh(bootGeo, MAT.boots)
  lbMesh.position.set(0, -0.75, 0.04)
  leftLeg.add(llMesh, lbMesh)

  const rightLeg = new THREE.Group()
  rightLeg.position.set(0.13, 0.82, 0)
  const rlMesh = new THREE.Mesh(legGeo, MAT.pants)
  rlMesh.position.y = -0.39
  rlMesh.castShadow = true
  const rbMesh = new THREE.Mesh(bootGeo, MAT.boots)
  rbMesh.position.set(0, -0.75, 0.04)
  rightLeg.add(rlMesh, rbMesh)

  // Torso (High-Vis Safety Vest + reflective stripes)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.66, 0.28), vestMat)
  torso.position.y = 1.18
  torso.castShadow = true

  const stripe1 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.07, 0.295), MAT.stripe)
  stripe1.position.y = 1.06
  const stripe2 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.07, 0.295), MAT.stripe)
  stripe2.position.y = 1.24

  // Head + Safety Hard Hat
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), MAT.skin)
  head.position.y = 1.68
  head.castShadow = true

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.195, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
    MAT.helmet,
  )
  helmet.position.y = 1.72
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 12), MAT.helmet)
  brim.position.set(0, 1.72, 0.04)

  // Arms (pivoted at shoulder y = 1.44)
  const armGeo = new THREE.BoxGeometry(0.14, 0.56, 0.16)
  const leftArm = new THREE.Group()
  leftArm.position.set(-0.33, 1.44, 0)
  const laMesh = new THREE.Mesh(armGeo, vestMat)
  laMesh.position.y = -0.24
  leftArm.add(laMesh)

  const rightArm = new THREE.Group()
  rightArm.position.set(0.33, 1.44, 0)
  const raMesh = new THREE.Mesh(armGeo, vestMat)
  raMesh.position.y = -0.24
  rightArm.add(raMesh)

  // Small carried pick box in front of hands (visible when carrying picked parcel)
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.28), MAT.parcel)
  box.position.set(0, 1.12, 0.28)
  box.castShadow = true

  // Warm golden-amber human floor marker ring
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.62, 24),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.72 }),
  )
  ring.rotation.x = -Math.PI / 2
  ring.position.y = 0.04

  g.add(leftLeg, rightLeg, torso, stripe1, stripe2, head, helmet, brim, leftArm, rightArm, box, ring)

  g.userData.setCarrying = (carrying) => {
    box.visible = !!carrying
  }

  g.userData.animateWalk = (phase, moving = true) => {
    if (!moving) {
      leftLeg.rotation.x = 0
      rightLeg.rotation.x = 0
      leftArm.rotation.x = box.visible ? -0.55 : -0.1
      rightArm.rotation.x = box.visible ? -0.55 : -0.1
      torso.position.y = 1.18
      return
    }
    const s = Math.sin(phase)
    leftLeg.rotation.x = s * 0.48
    rightLeg.rotation.x = -s * 0.48
    leftArm.rotation.x = (box.visible ? -0.55 : 0) - s * (box.visible ? 0.1 : 0.35)
    rightArm.rotation.x = (box.visible ? -0.55 : 0) + s * (box.visible ? 0.1 : 0.35)
    torso.position.y = 1.18 + Math.abs(s) * 0.035
  }

  return g
}

/**
 * Creates a distinct BinBot Shelf-Moving AMR Robot carrying a stocked e-commerce pod,
 * complete with spinning cyan LiDAR sensor and a live 400 mm Safety Halo ring.
 */
export function createBinBotRobot({ carryingPod = true } = {}) {
  const g = new THREE.Group()
  g.name = 'binbot_robot'

  // Low-profile square robotic drive chassis
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, 1.32), MAT.botBody)
  base.position.y = 0.26
  base.castShadow = true
  base.receiveShadow = true

  const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.12, 1.38), MAT.botDark)
  bumper.position.y = 0.15

  // 4 recessed wheels
  const wheelGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.12, 12)
  wheelGeo.rotateZ(Math.PI / 2)
  for (const [wx, wz] of [[-0.56, -0.42], [0.56, -0.42], [-0.56, 0.42], [0.56, 0.42]]) {
    const w = new THREE.Mesh(wheelGeo, MAT.botWheel)
    w.position.set(wx, 0.12, wz)
    g.add(w)
  }

  // Front LED status bar (changes green -> red on human safety halt!)
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  })
  const frontLed = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.06), ledMat)
  frontLed.position.set(0, 0.32, 0.67)

  // Spinning 360° Safety LiDAR Turret at front nose
  const lidar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.16, 14), MAT.lidar)
  lidar.position.set(0, 0.5, 0.48)

  // 400 mm Safety Halo floor ring (GREEN = clear, RED = human detected / braked!)
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.65,
  })
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.18, 32), haloMat)
  halo.rotation.x = -Math.PI / 2
  halo.position.y = 0.05

  g.add(base, bumper, frontLed, lidar, halo)

  // Carried E-Commerce Shelf Pod (tall rack with 3 shelves of colorful bins)
  const pod = new THREE.Group()
  pod.position.y = 0.46
  const postGeo = new THREE.BoxGeometry(0.06, 1.55, 0.06)
  for (const [px, pz] of [[-0.48, -0.48], [0.48, -0.48], [-0.48, 0.48], [0.48, 0.48]]) {
    const post = new THREE.Mesh(postGeo, MAT.podFrame)
    post.position.set(px, 0.78, pz)
    post.castShadow = true
    pod.add(post)
  }
  const shelfGeo = new THREE.BoxGeometry(1.02, 0.05, 1.02)
  const binMats = [MAT.binBlue, MAT.binCyan, MAT.binAmber, MAT.parcel]
  for (let lvl = 0; lvl < 3; lvl++) {
    const y = 0.12 + lvl * 0.52
    const shelf = new THREE.Mesh(shelfGeo, MAT.podShelf)
    shelf.position.y = y
    pod.add(shelf)
    for (let b = 0; b < 2; b++) {
      const bin = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.32, 0.78), binMats[(lvl + b) % binMats.length])
      bin.position.set(b === 0 ? -0.23 : 0.23, y + 0.19, 0)
      bin.castShadow = true
      pod.add(bin)
    }
  }
  pod.visible = !!carryingPod
  g.add(pod)

  g.userData.setPodState = (visible, liftOffset = 0) => {
    pod.visible = !!visible
    pod.position.y = 0.44 + liftOffset * 0.22
  }

  g.userData.setSafetyState = (halted) => {
    const col = halted ? 0xef4444 : 0x22c55e
    haloMat.color.setHex(col)
    haloMat.opacity = halted ? 0.92 : 0.58
    ledMat.color.setHex(col)
    ledMat.emissive.setHex(col)
    ledMat.emissiveIntensity = halted ? 2.8 : 1.5
  }

  g.userData.spinLidar = (dt) => {
    lidar.rotation.y += dt * 7.5
  }

  return g
}
