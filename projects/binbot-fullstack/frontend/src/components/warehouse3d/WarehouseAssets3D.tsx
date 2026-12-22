import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { getRobotVisualColor } from '@/lib/utils'
import type { HumanPicker, Robot } from '@/types/binbot'

/** Convert warehouse grid (x: 0..9, y: 0..6) to 3D world coordinates centered around origin */
export const GRID_SCALE = 2.2
export function gridToWorld(gx: number, gy: number): [number, number, number] {
  return [(gx - 4.5) * GRID_SCALE, 0, (gy - 3.0) * GRID_SCALE]
}

/** Stylized soft-shaded diorama tree (matches reference yard landscaping) */
export const StylizedTree3D: React.FC<{ position: [number, number, number]; scale?: number }> = ({
  position,
  scale = 1,
}) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.11, 0.16, 0.9, 8]} />
      <meshStandardMaterial color="#8D6E63" roughness={0.9} />
    </mesh>
    <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
      <dodecahedronGeometry args={[0.72, 1]} />
      <meshStandardMaterial color="#4ADE80" roughness={0.75} />
    </mesh>
    <mesh position={[0.25, 1.75, 0.15]} castShadow receiveShadow>
      <dodecahedronGeometry args={[0.45, 1]} />
      <meshStandardMaterial color="#22C55E" roughness={0.75} />
    </mesh>
  </group>
)

/** Corrugated shipping container parked on the yard apron */
export const ShippingContainer3D: React.FC<{
  position: [number, number, number]
  rotationY?: number
  color?: string
}> = ({ position, rotationY = 0, color = '#0D9488' }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <RoundedBox args={[3.4, 1.45, 1.45]} radius={0.05} smoothness={2} position={[0, 0.73, 0]} castShadow receiveShadow>
      <meshStandardMaterial color={color} roughness={0.45} metalness={0.15} />
    </RoundedBox>
    {[-1.2, -0.6, 0, 0.6, 1.2].map((rx) => (
      <mesh key={rx} position={[rx, 0.73, 0.73]} castShadow>
        <boxGeometry args={[0.08, 1.25, 0.04]} />
        <meshStandardMaterial color="#0F766E" roughness={0.5} />
      </mesh>
    ))}
  </group>
)

/** Sleek delivery truck docked at warehouse loading bays */
export const DeliveryTruck3D: React.FC<{
  id: string
  position: [number, number, number]
  rotationY?: number
  accentColor?: string
  statusLabel: string
  showLabel: boolean
  onClick?: () => void
}> = ({ id, position, rotationY = 0, accentColor = '#2563EB', statusLabel, showLabel, onClick }) => (
  <group position={position} rotation={[0, rotationY, 0]} onClick={(e) => { e.stopPropagation(); onClick?.() }}>
    {/* Cargo Box */}
    <RoundedBox args={[3.4, 1.7, 1.48]} radius={0.07} smoothness={3} position={[-0.65, 1.22, 0]} castShadow receiveShadow>
      <meshStandardMaterial color="#F8FAFC" roughness={0.35} metalness={0.05} />
    </RoundedBox>
    {/* Brand Stripe */}
    <mesh position={[-0.65, 1.25, 0.75]}>
      <boxGeometry args={[2.5, 0.32, 0.02]} />
      <meshStandardMaterial color={accentColor} roughness={0.3} />
    </mesh>
    <mesh position={[-0.65, 1.25, -0.75]}>
      <boxGeometry args={[2.5, 0.32, 0.02]} />
      <meshStandardMaterial color={accentColor} roughness={0.3} />
    </mesh>
    {/* Cab */}
    <RoundedBox args={[1.15, 1.38, 1.42]} radius={0.1} smoothness={3} position={[1.65, 1.04, 0]} castShadow receiveShadow>
      <meshStandardMaterial color={accentColor} roughness={0.3} metalness={0.15} />
    </RoundedBox>
    {/* Windshield */}
    <mesh position={[2.22, 1.24, 0]}>
      <boxGeometry args={[0.06, 0.56, 1.22]} />
      <meshStandardMaterial color="#1E293B" roughness={0.15} metalness={0.6} />
    </mesh>
    {/* Chassis */}
    <mesh position={[0.2, 0.42, 0]} castShadow>
      <boxGeometry args={[4.4, 0.24, 1.22]} />
      <meshStandardMaterial color="#334155" roughness={0.7} />
    </mesh>
    {/* Wheels */}
    {[
      [-1.55, 0.32, 0.68],
      [-1.55, 0.32, -0.68],
      [1.65, 0.32, 0.68],
      [1.65, 0.32, -0.68],
    ].map(([wx, wy, wz], idx) => (
      <mesh key={idx} position={[wx, wy, wz]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.32, 0.22, 16]} />
        <meshStandardMaterial color="#1E293B" roughness={0.85} />
      </mesh>
    ))}
    {showLabel && (
      <Html position={[0, 2.55, 0]} center distanceFactor={22} style={{ pointerEvents: 'none' }}>
        <div className="whitespace-nowrap rounded-full bg-[#2563EB] px-2.5 py-0.5 text-[10px] font-semibold text-white shadow-md">
          {id} · {statusLabel}
        </div>
      </Html>
    )}
  </group>
)

/** Royal-Blue & White Signature Warehouse Building flanking the north edge of the floor */
export const WarehouseBuilding3D: React.FC = () => (
  <group position={[0, 0, -10.4]}>
    {/* Main Royal Blue Hall */}
    <RoundedBox args={[23.5, 4.4, 5.2]} radius={0.12} smoothness={2} position={[0, 2.2, 0]} castShadow receiveShadow>
      <meshStandardMaterial color="#2563EB" roughness={0.45} metalness={0.1} />
    </RoundedBox>
    {/* Crisp White Roof Cap */}
    <RoundedBox args={[23.8, 0.38, 5.5]} radius={0.08} smoothness={2} position={[0, 4.45, 0]} castShadow receiveShadow>
      <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
    </RoundedBox>
    {/* Rooftop Skylights & HVAC Units */}
    {[-7.5, -2.5, 2.5, 7.5].map((sx, idx) => (
      <group key={idx} position={[sx, 4.72, 0]}>
        <RoundedBox args={[2.8, 0.22, 1.8]} radius={0.05} smoothness={2} castShadow>
          <meshStandardMaterial color="#93C5FD" roughness={0.2} metalness={0.3} />
        </RoundedBox>
      </group>
    ))}
    {[-10, 10].map((hx, i) => (
      <RoundedBox key={i} args={[1.3, 0.75, 1.3]} radius={0.06} smoothness={2} position={[hx, 5.0, -0.8]} castShadow>
        <meshStandardMaterial color="#CBD5E1" roughness={0.5} />
      </RoundedBox>
    ))}
    {/* White Front Architectural Trim */}
    <mesh position={[0, 3.85, 2.63]}>
      <boxGeometry args={[23.2, 0.55, 0.08]} />
      <meshStandardMaterial color="#FFFFFF" roughness={0.3} />
    </mesh>
    {/* 4 Recessed Loading Bay Doors facing the robotic floor */}
    {[-7.2, -2.4, 2.4, 7.2].map((bx, idx) => (
      <group key={idx} position={[bx, 0, 2.62]}>
        {/* Door Frame */}
        <mesh position={[0, 1.45, 0]}>
          <boxGeometry args={[2.45, 2.9, 0.14]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.4} />
        </mesh>
        {/* Recessed Interior */}
        <mesh position={[0, 1.35, 0.03]}>
          <boxGeometry args={[2.05, 2.65, 0.12]} />
          <meshStandardMaterial color="#1E293B" roughness={0.7} />
        </mesh>
        {/* Roll-up Door Slats (partially open) */}
        <mesh position={[0, 2.2, 0.08]}>
          <boxGeometry args={[2.02, 0.85, 0.06]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.45} />
        </mesh>
        {/* Glowing Bay Status Light */}
        <mesh position={[0, 3.15, 0.1]}>
          <boxGeometry args={[0.7, 0.14, 0.08]} />
          <meshStandardMaterial color="#22C55E" emissive="#22C55E" emissiveIntensity={0.8} />
        </mesh>
      </group>
    ))}
    {/* Facade Sign */}
    <Html position={[0, 4.95, 2.7]} center distanceFactor={28} style={{ pointerEvents: 'none' }}>
      <div className="rounded-lg bg-white/95 px-3 py-1 text-xs font-bold tracking-wide text-[#1E3A8A] shadow-md border border-blue-200 whitespace-nowrap">
        BINBOT · WH-01 ROBOTIC FULFILMENT HUB
      </div>
    </Html>
  </group>
)

/** Storage Rack Block with wooden pallets, cardboard cartons, and blue shrink-wrapped stock */
export const StorageRack3D: React.FC<{
  id: string
  gx: number
  gy: number
  widthCells: number
}> = ({ gx, gy, widthCells }) => {
  const [wx, , wz] = gridToWorld(gx + (widthCells - 1) * 0.5, gy)
  const rackW = widthCells * GRID_SCALE - 0.55
  return (
    <group position={[wx, 0, wz]}>
      {/* Base Floor Pad */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[rackW + 0.3, 0.04, 1.55]} />
        <meshStandardMaterial color="#DBEAFE" roughness={0.8} />
      </mesh>
      {/* Steel Uprights */}
      {[-rackW / 2, 0, rackW / 2].map((ux, i) =>
        [-0.58, 0.58].map((uz, j) => (
          <mesh key={`${i}-${j}`} position={[ux, 1.05, uz]} castShadow>
            <boxGeometry args={[0.09, 2.1, 0.09]} />
            <meshStandardMaterial color="#1D4ED8" roughness={0.4} metalness={0.35} />
          </mesh>
        ))
      )}
      {/* Orange Crossbeams (2 levels) */}
      {[0.95, 1.85].map((ly, idx) => (
        <React.Fragment key={idx}>
          <mesh position={[0, ly, 0.58]} castShadow>
            <boxGeometry args={[rackW, 0.08, 0.08]} />
            <meshStandardMaterial color="#F97316" roughness={0.4} />
          </mesh>
          <mesh position={[0, ly, -0.58]} castShadow>
            <boxGeometry args={[rackW, 0.08, 0.08]} />
            <meshStandardMaterial color="#F97316" roughness={0.4} />
          </mesh>
        </React.Fragment>
      ))}
      {/* Pallets + Cardboard & Blue-Wrapped Boxes */}
      {[-rackW * 0.25, rackW * 0.25].map((px, idx) => (
        <group key={idx} position={[px, 0, 0]}>
          {/* Ground Pallet */}
          <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.15, 0.14, 1.05]} />
            <meshStandardMaterial color="#B45309" roughness={0.85} />
          </mesh>
          <RoundedBox args={[0.98, 0.65, 0.92]} radius={0.04} smoothness={2} position={[0, 0.5, 0]} castShadow receiveShadow>
            <meshStandardMaterial color={idx % 2 === 0 ? '#D6A77A' : '#3B82F6'} roughness={0.65} />
          </RoundedBox>
          {/* Upper Level Pallet */}
          <mesh position={[0, 1.05, 0]} castShadow>
            <boxGeometry args={[1.15, 0.12, 1.05]} />
            <meshStandardMaterial color="#B45309" roughness={0.85} />
          </mesh>
          <RoundedBox args={[0.92, 0.62, 0.88]} radius={0.04} smoothness={2} position={[0, 1.42, 0]} castShadow>
            <meshStandardMaterial color={idx % 2 === 0 ? '#E2B887' : '#C6925E'} roughness={0.7} />
          </RoundedBox>
        </group>
      ))}
    </group>
  )
}

/** Charging Pedestal (C1, C2) */
export const ChargingStation3D: React.FC<{ label: string; position: [number, number, number] }> = ({
  label,
  position,
}) => (
  <group position={position}>
    <RoundedBox args={[0.55, 1.35, 0.45]} radius={0.06} smoothness={2} position={[0, 0.68, 0]} castShadow receiveShadow>
      <meshStandardMaterial color="#F8FAFC" roughness={0.3} />
    </RoundedBox>
    <mesh position={[0, 0.95, 0.23]}>
      <boxGeometry args={[0.32, 0.22, 0.03]} />
      <meshStandardMaterial color="#22C55E" emissive="#22C55E" emissiveIntensity={0.9} />
    </mesh>
    <Html position={[0, 1.65, 0]} center distanceFactor={24} style={{ pointerEvents: 'none' }}>
      <div className="rounded bg-emerald-600 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white shadow">
        {label}
      </div>
    </Html>
  </group>
)

/** Stylized Human Warehouse Picker on Walkways */
export const HumanPicker3D: React.FC<{
  picker: HumanPicker
  showLabel: boolean
  onClick: () => void
}> = ({ picker, showLabel, onClick }) => {
  const groupRef = useRef<THREE.Group>(null)
  const target = useMemo(() => gridToWorld(picker.x_position, picker.y_position), [picker.x_position, picker.y_position])

  useFrame((state, delta) => {
    if (!groupRef.current) return
    groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, target[0], Math.min(1, delta * 5))
    groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, target[2], Math.min(1, delta * 5))
    groupRef.current.position.y = picker.in_crossing_zone
      ? Math.abs(Math.sin(state.clock.elapsedTime * 5)) * 0.08
      : 0
  })

  return (
    <group
      ref={groupRef}
      position={[target[0], 0, target[2]]}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
    >
      {picker.in_crossing_zone && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
          <ringGeometry args={[0.62, 0.85, 28]} />
          <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={0.9} side={THREE.DoubleSide} />
        </mesh>
      )}
      {/* Legs */}
      <mesh position={[0, 0.35, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.14, 0.7, 10]} />
        <meshStandardMaterial color="#1E293B" roughness={0.7} />
      </mesh>
      {/* High-Vis Safety Vest Torso */}
      <mesh position={[0, 0.88, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.19, 0.52, 12]} />
        <meshStandardMaterial color={picker.in_crossing_zone ? '#F97316' : '#FACC15'} roughness={0.45} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 1.3, 0]} castShadow>
        <sphereGeometry args={[0.18, 14, 14]} />
        <meshStandardMaterial color="#FDBA74" roughness={0.6} />
      </mesh>
      {/* Safety Helmet */}
      <mesh position={[0, 1.38, 0]} castShadow>
        <sphereGeometry args={[0.2, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
        <meshStandardMaterial color="#F59E0B" roughness={0.35} />
      </mesh>
      {showLabel && (
        <Html position={[0, 1.95, 0]} center distanceFactor={20} style={{ pointerEvents: 'none' }}>
          <div
            className={`whitespace-nowrap rounded-full px-2 py-0.5 font-mono text-[9px] font-bold shadow ${
              picker.in_crossing_zone
                ? 'bg-red-600 text-white animate-pulse'
                : 'bg-amber-400 text-slate-950'
            }`}
          >
            {picker.id} {picker.in_crossing_zone ? '· CROSSING' : ''}
          </div>
        </Html>
      )}
    </group>
  )
}

/** Smoothly animated miniature BinBot AMR / Forklift-style shelf mover */
export const AutonomousRobot3D: React.FC<{
  robot: Robot
  isSelected: boolean
  showLabel: boolean
  onSelect: () => void
}> = ({ robot, isSelected, showLabel, onSelect }) => {
  const groupRef = useRef<THREE.Group>(null)
  const liftRef = useRef<THREE.Group>(null)
  const visual = getRobotVisualColor(robot)
  const target = useMemo(() => gridToWorld(robot.x_position, robot.y_position), [robot.x_position, robot.y_position])
  const isStopped =
    robot.safety_interlock === 'STOPPED' || robot.safety_interlock === 'STOP_REQUESTED'
  const isCarrying =
    robot.status === 'Lifting' || robot.status === 'Transporting' || robot.status === 'Delivering'

  useFrame((state, delta) => {
    if (!groupRef.current) return
    const curr = groupRef.current.position
    const dx = target[0] - curr.x
    const dz = target[2] - curr.z
    if (Math.hypot(dx, dz) > 0.02) {
      const targetYaw = Math.atan2(dx, dz)
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetYaw,
        Math.min(1, delta * 8)
      )
    }
    curr.x = THREE.MathUtils.lerp(curr.x, target[0], Math.min(1, delta * 5.5))
    curr.z = THREE.MathUtils.lerp(curr.z, target[2], Math.min(1, delta * 5.5))

    if (liftRef.current) {
      const desiredY = isCarrying ? 0.56 : 0.36
      liftRef.current.position.y = THREE.MathUtils.lerp(
        liftRef.current.position.y,
        desiredY,
        Math.min(1, delta * 6)
      )
    }
    void state
  })

  return (
    <group
      ref={groupRef}
      position={[target[0], 0, target[2]]}
      onClick={(e) => {
        e.stopPropagation()
        onSelect()
      }}
    >
      {/* Selection / Emergency Stop Floor Ring */}
      {(isSelected || isStopped || robot.status === 'Fault') && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
          <ringGeometry args={[0.82, 1.05, 32]} />
          <meshStandardMaterial
            color={isStopped || robot.status === 'Fault' ? '#EF4444' : '#2563EB'}
            emissive={isStopped || robot.status === 'Fault' ? '#EF4444' : '#2563EB'}
            emissiveIntensity={0.8}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Main AMR Base Chassis (Industrial Yellow/White Miniature) */}
      <RoundedBox args={[1.05, 0.38, 1.25]} radius={0.09} smoothness={3} position={[0, 0.28, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={!robot.is_online ? '#94A3B8' : '#F59E0B'} roughness={0.32} metalness={0.18} />
      </RoundedBox>

      {/* Dark Bumper & LiDAR Sensor Front Bar */}
      <RoundedBox args={[1.08, 0.14, 0.24]} radius={0.04} smoothness={2} position={[0, 0.18, 0.55]} castShadow>
        <meshStandardMaterial color="#1E293B" roughness={0.5} />
      </RoundedBox>
      {/* Glowing Status LED Strip */}
      <mesh position={[0, 0.48, 0.52]}>
        <boxGeometry args={[0.78, 0.08, 0.12]} />
        <meshStandardMaterial color={visual.hex} emissive={visual.hex} emissiveIntensity={1.1} />
      </mesh>

      {/* Wheels */}
      {[
        [-0.5, 0.15, 0.36],
        [0.5, 0.15, 0.36],
        [-0.5, 0.15, -0.36],
        [0.5, 0.15, -0.36],
      ].map(([wx, wy, wz], idx) => (
        <mesh key={idx} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.15, 0.15, 0.14, 14]} />
          <meshStandardMaterial color="#0F172A" roughness={0.85} />
        </mesh>
      ))}

      {/* Scissor-Lift Platform + Optional Carried Shelf/Boxes */}
      <group ref={liftRef} position={[0, 0.36, 0]}>
        <RoundedBox args={[0.86, 0.1, 0.96]} radius={0.03} smoothness={2} position={[0, 0.16, 0]} castShadow>
          <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.4} />
        </RoundedBox>
        {isCarrying && (
          <group position={[0, 0.24, 0]}>
            {/* Wooden Pallet */}
            <mesh position={[0, 0.05, 0]} castShadow>
              <boxGeometry args={[0.92, 0.1, 0.92]} />
              <meshStandardMaterial color="#B45309" roughness={0.85} />
            </mesh>
            {/* Cardboard Cargo Boxes */}
            <RoundedBox args={[0.78, 0.52, 0.78]} radius={0.04} smoothness={2} position={[0, 0.36, 0]} castShadow>
              <meshStandardMaterial color="#D6A77A" roughness={0.7} />
            </RoundedBox>
          </group>
        )}
      </group>

      {/* Floating 3D Callout Pill (Exact WareTrack style!) */}
      {(showLabel || isSelected || isStopped || robot.status === 'Fault') && (
        <Html position={[0, isCarrying ? 1.85 : 1.35, 0]} center distanceFactor={20} style={{ pointerEvents: 'none' }}>
          <div
            className="flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white shadow-lg border border-white/30"
            style={{ backgroundColor: isSelected ? '#1D4ED8' : visual.hex }}
          >
            <span>{robot.id}</span>
            <span className="opacity-90 font-medium">{visual.label}</span>
          </div>
        </Html>
      )}
    </group>
  )
}
