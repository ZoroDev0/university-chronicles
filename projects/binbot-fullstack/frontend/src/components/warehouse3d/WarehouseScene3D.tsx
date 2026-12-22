import React, { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Html, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import {
  AutonomousRobot3D,
  ChargingStation3D,
  DeliveryTruck3D,
  GRID_SCALE,
  gridToWorld,
  HumanPicker3D,
  ShippingContainer3D,
  StorageRack3D,
  StylizedTree3D,
  WarehouseBuilding3D,
} from '@/components/warehouse3d/WarehouseAssets3D'
import type { AisleSegment, HumanPicker, Robot, WarehouseMapData } from '@/types/binbot'

export interface CameraCommand {
  type: 'zoomIn' | 'zoomOut' | 'reset' | 'focus'
  target?: [number, number, number]
  nonce: number
}

interface SceneProps {
  mapData: WarehouseMapData
  selectedRobotId: string | null
  selectedSegmentId: string | null
  showLabels: boolean
  followSelected: boolean
  cameraCommand: CameraCommand | null
  onSelectRobot: (robotId: string) => void
  onSelectSegment: (segment: AisleSegment) => void
  onSelectPicker: (picker: HumanPicker) => void
  onClearSelection: () => void
}

const DEFAULT_CAM_POS = new THREE.Vector3(17, 15.5, 17.5)
const DEFAULT_TARGET = new THREE.Vector3(0, 0, -0.8)

const CameraRig: React.FC<{
  cameraCommand: CameraCommand | null
  followRobot: Robot | undefined
  followSelected: boolean
}> = ({ cameraCommand, followRobot, followSelected }) => {
  const controlsRef = useRef<OrbitControlsImpl>(null)
  const { camera } = useThree()
  const desiredTarget = useRef<THREE.Vector3 | null>(null)
  const desiredPos = useRef<THREE.Vector3 | null>(null)

  useEffect(() => {
    if (!cameraCommand || !controlsRef.current) return
    if (cameraCommand.type === 'reset') {
      desiredTarget.current = DEFAULT_TARGET.clone()
      desiredPos.current = DEFAULT_CAM_POS.clone()
    } else if (cameraCommand.type === 'focus' && cameraCommand.target) {
      const t = new THREE.Vector3(...cameraCommand.target)
      desiredTarget.current = t
      desiredPos.current = new THREE.Vector3(t.x + 8.5, 8.5, t.z + 9.0)
    } else if (cameraCommand.type === 'zoomIn') {
      const dir = new THREE.Vector3().subVectors(controlsRef.current.target, camera.position).multiplyScalar(0.22)
      desiredPos.current = camera.position.clone().add(dir)
    } else if (cameraCommand.type === 'zoomOut') {
      const dir = new THREE.Vector3().subVectors(camera.position, controlsRef.current.target).multiplyScalar(0.25)
      desiredPos.current = camera.position.clone().add(dir)
    }
  }, [cameraCommand, camera])

  useFrame((_state, delta) => {
    if (!controlsRef.current) return
    if (followSelected && followRobot) {
      const [wx, , wz] = gridToWorld(followRobot.x_position, followRobot.y_position)
      controlsRef.current.target.lerp(new THREE.Vector3(wx, 0.4, wz), Math.min(1, delta * 4))
    } else if (desiredTarget.current) {
      controlsRef.current.target.lerp(desiredTarget.current, Math.min(1, delta * 5))
      if (controlsRef.current.target.distanceTo(desiredTarget.current) < 0.08) {
        desiredTarget.current = null
      }
    }
    if (desiredPos.current) {
      camera.position.lerp(desiredPos.current, Math.min(1, delta * 5))
      if (camera.position.distanceTo(desiredPos.current) < 0.12) {
        desiredPos.current = null
      }
    }
    controlsRef.current.update()
  })

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={7}
      maxDistance={42}
      maxPolarAngle={Math.PI / 2.22}
      minPolarAngle={0.22}
      onStart={() => {
        desiredPos.current = null
        desiredTarget.current = null
      }}
    />
  )
}

/** Interactive 3D floor segment strip */
const FloorSegment3D: React.FC<{
  segment: AisleSegment
  start: [number, number, number]
  end: [number, number, number]
  isSelected: boolean
  showLabel: boolean
  onSelect: () => void
}> = ({ segment, start, end, isSelected, showLabel, onSelect }) => {
  const dx = end[0] - start[0]
  const dz = end[2] - start[2]
  const length = Math.hypot(dx, dz)
  const angle = Math.atan2(dx, dz)
  const midX = (start[0] + end[0]) / 2
  const midZ = (start[2] + end[2]) / 2

  const color =
    segment.status === 'RECONCILIATION_REQUIRED'
      ? '#EF4444'
      : segment.status === 'BLOCKED_BY_HUMAN'
        ? '#F97316'
        : segment.status === 'OCCUPIED'
          ? '#0EA5E9'
          : segment.status === 'RESERVED'
            ? '#22C55E'
            : isSelected
              ? '#2563EB'
              : '#CBD5E1'

  const isHighlighted = segment.status !== 'AVAILABLE' || isSelected

  return (
    <group
      position={[midX, 0.025, midZ]}
      rotation={[0, angle, 0]}
      onClick={(e) => {
        e.stopPropagation()
        onSelect()
      }}
    >
      <mesh receiveShadow>
        <boxGeometry args={[isHighlighted ? 0.56 : 0.34, 0.03, length - 0.16]} />
        <meshStandardMaterial
          color={color}
          emissive={isHighlighted ? color : '#000000'}
          emissiveIntensity={isHighlighted ? 0.45 : 0}
          roughness={0.5}
        />
      </mesh>
      {(isHighlighted || (showLabel && segment.id === 'A-01')) && (
        <Html position={[0, 0.32, 0]} center distanceFactor={24} style={{ pointerEvents: 'none' }}>
          <div
            className="rounded px-1.5 py-0.5 font-mono text-[9px] font-bold text-white shadow"
            style={{ backgroundColor: isHighlighted ? color : '#475569' }}
          >
            {segment.id}
            {segment.reserved_by ? ` · ${segment.reserved_by}` : ''}
          </div>
        </Html>
      )}
    </group>
  )
}

export const WarehouseScene3D: React.FC<SceneProps> = ({
  mapData,
  selectedRobotId,
  selectedSegmentId,
  showLabels,
  followSelected,
  cameraCommand,
  onSelectRobot,
  onSelectSegment,
  onSelectPicker,
  onClearSelection,
}) => {
  const nodeMap = useMemo(() => new Map(mapData.nodes.map((n) => [n.id, n])), [mapData.nodes])
  const followRobot = mapData.active_robots.find((r) => r.id === selectedRobotId)

  return (
    <div className="h-full w-full bg-gradient-to-b from-[#DCE9FA] via-[#EAF1FB] to-[#F3F7FD]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [17, 15.5, 17.5], fov: 36, near: 0.5, far: 160 }}
        onPointerMissed={() => onClearSelection()}
      >
        <color attach="background" args={['#E9F1FC']} />
        <fog attach="fog" args={['#E9F1FC', 42, 95]} />

        {/* Studio Architectural Diorama Lighting */}
        <hemisphereLight args={['#FFFFFF', '#CBD5E1', 0.95]} />
        <directionalLight
          position={[18, 28, 16]}
          intensity={1.35}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-left={-24}
          shadow-camera-right={24}
          shadow-camera-top={24}
          shadow-camera-bottom={-24}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[-16, 12, -12]} intensity={0.42} color="#BFDBFE" />

        {/* Surrounding Landscape & Apron */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]} receiveShadow>
          <planeGeometry args={[140, 140]} />
          <meshStandardMaterial color="#E6EEF8" roughness={0.95} />
        </mesh>

        {/* Landscaped Green Grass Strips */}
        <mesh position={[-15.5, -0.02, 0]} receiveShadow>
          <boxGeometry args={[4.2, 0.05, 32]} />
          <meshStandardMaterial color="#BBF7D0" roughness={0.9} />
        </mesh>
        <mesh position={[15.5, -0.02, 0]} receiveShadow>
          <boxGeometry args={[4.2, 0.05, 32]} />
          <meshStandardMaterial color="#BBF7D0" roughness={0.9} />
        </mesh>

        {/* Main Concrete Warehouse Deck (Robotic Floor + Yard) */}
        <mesh position={[0, -0.01, -0.5]} receiveShadow>
          <boxGeometry args={[26.5, 0.06, 25]} />
          <meshStandardMaterial color="#F1F5F9" roughness={0.85} />
        </mesh>

        {/* Exterior Access Road along South Apron */}
        <mesh position={[0, 0.0, 12.2]} receiveShadow>
          <boxGeometry args={[36, 0.04, 4.6]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.85} />
        </mesh>
        {/* Dashed Road Markings */}
        {[-12, -8, -4, 0, 4, 8, 12].map((dx) => (
          <mesh key={dx} position={[dx, 0.03, 12.2]}>
            <boxGeometry args={[2.1, 0.01, 0.16]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.6} />
          </mesh>
        ))}

        {/* Row 4 Human Walkway Crossing Corridor */}
        <mesh position={[0, 0.02, (4 - 3.0) * GRID_SCALE]} receiveShadow>
          <boxGeometry args={[21.5, 0.02, 1.35]} />
          <meshStandardMaterial color="#FFEDD5" roughness={0.7} />
        </mesh>
        {[-9, -6, -3, 0, 3, 6, 9].map((wx) => (
          <mesh key={wx} position={[wx, 0.032, (4 - 3.0) * GRID_SCALE]}>
            <boxGeometry args={[1.1, 0.01, 0.14]} />
            <meshStandardMaterial color="#F97316" roughness={0.5} />
          </mesh>
        ))}

        {/* Iconic Royal-Blue Warehouse Hall */}
        <WarehouseBuilding3D />

        {/* Storage Racks with Pallets & Cargo */}
        {mapData.racks.map((rack) => (
          <StorageRack3D key={rack.id} id={rack.id} gx={rack.x} gy={rack.y} widthCells={rack.width} />
        ))}

        {/* Interactive Aisle Segments */}
        {mapData.segments.map((seg) => {
          const u = nodeMap.get(seg.start_node)
          const v = nodeMap.get(seg.end_node)
          if (!u || !v) return null
          return (
            <FloorSegment3D
              key={seg.id}
              segment={seg}
              start={gridToWorld(u.x, u.y)}
              end={gridToWorld(v.x, v.y)}
              isSelected={seg.id === selectedSegmentId}
              showLabel={showLabels}
              onSelect={() => onSelectSegment(seg)}
            />
          )
        })}

        {/* Pickup & Delivery Floor Pads */}
        {mapData.pickup_stations.map((st) => {
          const [px, , pz] = gridToWorld(st.x, st.y)
          return (
            <group key={st.id} position={[px, 0.03, pz]}>
              <mesh receiveShadow>
                <boxGeometry args={[1.2, 0.02, 1.0]} />
                <meshStandardMaterial color="#DCFCE7" roughness={0.6} />
              </mesh>
              {showLabels && (
                <Html position={[0, 0.25, 0]} center distanceFactor={26} style={{ pointerEvents: 'none' }}>
                  <span className="rounded bg-emerald-700/90 px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-white">
                    {st.id}
                  </span>
                </Html>
              )}
            </group>
          )
        })}
        {mapData.delivery_stations.map((st) => {
          const [dx, , dz] = gridToWorld(st.x, st.y)
          return (
            <group key={st.id} position={[dx, 0.03, dz]}>
              <mesh receiveShadow>
                <boxGeometry args={[1.2, 0.02, 1.0]} />
                <meshStandardMaterial color="#DBEAFE" roughness={0.6} />
              </mesh>
              {showLabels && (
                <Html position={[0, 0.25, 0]} center distanceFactor={26} style={{ pointerEvents: 'none' }}>
                  <span className="rounded bg-blue-700/90 px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-white">
                    {st.id}
                  </span>
                </Html>
              )}
            </group>
          )
        })}

        {/* Charging Docks */}
        <ChargingStation3D label="C1" position={[-11.8, 0, -5.8]} />
        <ChargingStation3D label="C2" position={[-11.8, 0, -3.4]} />

        {/* Docked & Staging Trucks (Visual Yard Fleet matching reference) */}
        <DeliveryTruck3D
          id="TRK-2205"
          position={[-7.2, 0, 9.2]}
          rotationY={Math.PI / 2}
          accentColor="#2563EB"
          statusLabel="Loading"
          showLabel={showLabels}
        />
        <DeliveryTruck3D
          id="TRK-2207"
          position={[0.6, 0, 9.2]}
          rotationY={Math.PI / 2}
          accentColor="#0EA5E9"
          statusLabel="Docked"
          showLabel={showLabels}
        />
        <DeliveryTruck3D
          id="TRK-2451"
          position={[8.2, 0, 12.1]}
          rotationY={Math.PI}
          accentColor="#F97316"
          statusLabel="En route"
          showLabel={showLabels}
        />

        {/* Yard Shipping Containers */}
        <ShippingContainer3D position={[-12.2, 0, 4.2]} rotationY={Math.PI / 2} color="#0D9488" />
        <ShippingContainer3D position={[12.2, 0, -3.0]} rotationY={Math.PI / 2} color="#1D4ED8" />

        {/* Stylized Perimeter Trees */}
        <StylizedTree3D position={[-15.2, 0, -9.5]} scale={1.15} />
        <StylizedTree3D position={[-15.6, 0, -3.5]} scale={0.95} />
        <StylizedTree3D position={[-15.0, 0, 5.5]} scale={1.1} />
        <StylizedTree3D position={[15.4, 0, -8.5]} scale={1.2} />
        <StylizedTree3D position={[15.0, 0, 2.0]} scale={0.95} />
        <StylizedTree3D position={[15.5, 0, 8.2]} scale={1.05} />

        {/* Live Human Pickers */}
        {mapData.visible_pickers.map((picker) => (
          <HumanPicker3D
            key={picker.id}
            picker={picker}
            showLabel={showLabels}
            onClick={() => onSelectPicker(picker)}
          />
        ))}

        {/* Live Active BinBot Robots */}
        {mapData.active_robots.map((robot) => (
          <AutonomousRobot3D
            key={robot.id}
            robot={robot}
            isSelected={robot.id === selectedRobotId}
            showLabel={showLabels}
            onSelect={() => onSelectRobot(robot.id)}
          />
        ))}

        <ContactShadows position={[0, 0.01, 0]} opacity={0.32} scale={42} blur={1.8} far={14} />

        <CameraRig
          cameraCommand={cameraCommand}
          followRobot={followRobot}
          followSelected={followSelected}
        />
      </Canvas>
    </div>
  )
}
