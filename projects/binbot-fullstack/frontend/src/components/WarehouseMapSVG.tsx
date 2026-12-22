import React from 'react'
import { getRobotVisualColor } from '@/lib/utils'
import type { AisleSegment, HumanPicker, Robot, WarehouseMapData } from '@/types/binbot'

interface Props {
  mapData: WarehouseMapData
  selectedRobotId: string | null
  onSelectRobot: (robotId: string) => void
  onSelectSegment?: (segment: AisleSegment) => void
}

const CELL = 82
const PAD_X = 56
const PAD_Y = 50

function toPx(x: number, y: number) {
  return {
    cx: PAD_X + x * CELL,
    cy: PAD_Y + y * CELL,
  }
}

export const WarehouseMapSVG: React.FC<Props> = ({
  mapData,
  selectedRobotId,
  onSelectRobot,
  onSelectSegment,
}) => {
  const width = PAD_X * 2 + (mapData.grid_width - 1) * CELL
  const height = PAD_Y * 2 + (mapData.grid_height - 1) * CELL

  const nodeMap = new Map(mapData.nodes.map((n) => [n.id, n]))

  const getSegmentColor = (seg: AisleSegment) => {
    if (seg.status === 'RECONCILIATION_REQUIRED') return '#EF4444'
    if (seg.status === 'BLOCKED_BY_HUMAN') return '#F97316'
    if (seg.status === 'OCCUPIED') return '#38BDF8'
    if (seg.status === 'RESERVED') return '#A3E635'
    if (seg.is_walkway_crossing) return '#475569'
    return '#263042'
  }

  return (
    <div className="w-full overflow-x-auto rounded-md border border-[#232936] bg-[#0B0D10] p-2">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="mx-auto h-auto min-w-[700px] w-full max-w-[940px] select-none"
        role="img"
        aria-label="Interactive 2D Robotic Warehouse Floor Map"
      >
        <defs>
          <pattern id="walkwayStripe" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="4" height="8" fill="#F97316" fillOpacity="0.18" />
          </pattern>
        </defs>

        {/* Subtle Grid Background */}
        {Array.from({ length: mapData.grid_width }).map((_, x) => (
          <line
            key={`gx-${x}`}
            x1={PAD_X + x * CELL}
            y1={PAD_Y - 16}
            x2={PAD_X + x * CELL}
            y2={height - PAD_Y + 16}
            stroke="#161B26"
            strokeWidth={1}
          />
        ))}
        {Array.from({ length: mapData.grid_height }).map((_, y) => (
          <line
            key={`gy-${y}`}
            x1={PAD_X - 16}
            y1={PAD_Y + y * CELL}
            x2={width - PAD_X + 16}
            y2={PAD_Y + y * CELL}
            stroke="#161B26"
            strokeWidth={1}
          />
        ))}

        {/* Human Walkway Crossing Corridor (Row 4) */}
        <rect
          x={PAD_X - 24}
          y={PAD_Y + 4 * CELL - 18}
          width={(mapData.grid_width - 1) * CELL + 48}
          height={36}
          rx={6}
          fill="url(#walkwayStripe)"
          stroke="#F97316"
          strokeOpacity={0.35}
          strokeDasharray="4 4"
        />
        <text
          x={PAD_X - 16}
          y={PAD_Y + 4 * CELL - 22}
          fill="#FB923C"
          fontSize={10}
          fontFamily="monospace"
          fontWeight={600}
        >
          HUMAN WALKWAY &amp; SAFETY CROSSING CORRIDOR (ROW 4)
        </text>

        {/* Storage Racks */}
        {mapData.racks.map((rack) => {
          const topLeft = toPx(rack.x, rack.y)
          return (
            <g key={rack.id}>
              <rect
                x={topLeft.cx - 24}
                y={topLeft.cy - 22}
                width={rack.width * CELL - 34}
                height={44}
                rx={5}
                fill="#161B24"
                stroke="#2E3748"
                strokeWidth={1.5}
              />
              <text
                x={topLeft.cx - 24 + (rack.width * CELL - 34) / 2}
                y={topLeft.cy + 4}
                textAnchor="middle"
                fill="#64748B"
                fontSize={10}
                fontFamily="monospace"
              >
                RACK {rack.id}
              </text>
            </g>
          )
        })}

        {/* Aisle Segments */}
        {mapData.segments.map((seg) => {
          const u = nodeMap.get(seg.start_node)
          const v = nodeMap.get(seg.end_node)
          if (!u || !v) return null
          const p1 = toPx(u.x, u.y)
          const p2 = toPx(v.x, v.y)
          const mx = (p1.cx + p2.cx) / 2
          const my = (p1.cy + p2.cy) / 2
          const color = getSegmentColor(seg)
          const isHighlighted = seg.status !== 'AVAILABLE'

          return (
            <g
              key={seg.id}
              className="cursor-pointer"
              onClick={() => onSelectSegment?.(seg)}
            >
              <line
                x1={p1.cx}
                y1={p1.cy}
                x2={p2.cx}
                y2={p2.cy}
                stroke={color}
                strokeWidth={isHighlighted ? 7 : 3.5}
                strokeLinecap="round"
                strokeOpacity={isHighlighted ? 0.92 : 0.7}
              />
              {(isHighlighted || seg.id === 'A-01') && (
                <g>
                  <rect
                    x={mx - 16}
                    y={my - 8}
                    width={32}
                    height={15}
                    rx={3}
                    fill="#0B0D10"
                    stroke={color}
                    strokeWidth={1}
                  />
                  <text
                    x={mx}
                    y={my + 3}
                    textAnchor="middle"
                    fill={isHighlighted ? color : '#94A3B8'}
                    fontSize={8.5}
                    fontFamily="monospace"
                    fontWeight={700}
                  >
                    {seg.id}
                  </text>
                </g>
              )}
              <title>
                {`${seg.id} (${seg.start_node} <-> ${seg.end_node}) | Status: ${seg.status} | Reserved: ${
                  seg.reserved_by || 'None'
                } | Occupied: ${seg.occupied_by || 'None'}`}
              </title>
            </g>
          )
        })}

        {/* Pickup Stations */}
        {mapData.pickup_stations.map((st) => {
          const { cx, cy } = toPx(st.x, st.y)
          return (
            <g key={st.id}>
              <rect
                x={cx - 16}
                y={cy - 12}
                width={32}
                height={24}
                rx={4}
                fill="#0F291E"
                stroke="#22C55E"
                strokeWidth={1.2}
              />
              <text
                x={cx}
                y={cy + 3}
                textAnchor="middle"
                fill="#86EFAC"
                fontSize={9}
                fontFamily="monospace"
                fontWeight={700}
              >
                {st.id}
              </text>
            </g>
          )
        })}

        {/* Delivery Stations */}
        {mapData.delivery_stations.map((st) => {
          const { cx, cy } = toPx(st.x, st.y)
          return (
            <g key={st.id}>
              <rect
                x={cx - 16}
                y={cy - 12}
                width={32}
                height={24}
                rx={4}
                fill="#172554"
                stroke="#38BDF8"
                strokeWidth={1.2}
              />
              <text
                x={cx}
                y={cy + 3}
                textAnchor="middle"
                fill="#7DD3FC"
                fontSize={9}
                fontFamily="monospace"
                fontWeight={700}
              >
                {st.id}
              </text>
            </g>
          )
        })}

        {/* Walkway Labels */}
        {mapData.walkways.map((w) => {
          const { cx, cy } = toPx(w.x, w.y)
          return (
            <g key={w.id}>
              <circle cx={cx} cy={cy} r={6} fill="#1E293B" stroke="#F97316" strokeWidth={1.5} />
              <text
                x={cx}
                y={cy + 18}
                textAnchor="middle"
                fill="#FDBA74"
                fontSize={8.5}
                fontFamily="monospace"
              >
                {w.id}
              </text>
            </g>
          )
        })}

        {/* Human Picker Markers */}
        {mapData.visible_pickers.map((picker: HumanPicker, idx: number) => {
          const { cx, cy } = toPx(picker.x_position, picker.y_position)
          const offsetX = picker.in_crossing_zone ? 0 : (idx % 2 === 0 ? -18 : 18)
          const offsetY = picker.in_crossing_zone ? 0 : -18
          return (
            <g
              key={picker.id}
              style={{ transition: 'transform 350ms ease-out' }}
              transform={`translate(${cx + offsetX}, ${cy + offsetY})`}
            >
              {picker.in_crossing_zone && (
                <circle r={17} fill="#EF4444" fillOpacity={0.22} stroke="#EF4444" strokeWidth={1.5} strokeDasharray="3 2" />
              )}
              <polygon
                points="0,-9 8,7 -8,7"
                fill={picker.in_crossing_zone ? '#F97316' : '#FACC15'}
                stroke="#0B0D10"
                strokeWidth={1.5}
              />
              <text
                y={16}
                textAnchor="middle"
                fill={picker.in_crossing_zone ? '#FCA5A5' : '#FDE047'}
                fontSize={8}
                fontFamily="monospace"
                fontWeight={700}
              >
                {picker.id}
              </text>
              <title>{`${picker.id} (${picker.name}) — ${picker.status} at ${picker.current_location}`}</title>
            </g>
          )
        })}

        {/* Active Robot Markers */}
        {mapData.active_robots.map((robot: Robot) => {
          const { cx, cy } = toPx(robot.x_position, robot.y_position)
          const visual = getRobotVisualColor(robot)
          const isSelected = robot.id === selectedRobotId
          const isStopped =
            robot.safety_interlock === 'STOPPED' || robot.safety_interlock === 'STOP_REQUESTED'

          return (
            <g
              key={robot.id}
              onClick={() => onSelectRobot(robot.id)}
              className="cursor-pointer"
              style={{ transition: 'transform 450ms ease-in-out' }}
              transform={`translate(${cx}, ${cy})`}
            >
              {isSelected && (
                <circle r={20} fill="none" stroke="#A3E635" strokeWidth={2} strokeDasharray="4 2" />
              )}
              {isStopped && (
                <circle r={16} fill="#EF4444" fillOpacity={0.25} stroke="#EF4444" strokeWidth={2} />
              )}
              <circle
                r={12}
                fill={visual.hex}
                stroke="#0B0D10"
                strokeWidth={2}
              />
              <text
                y={3.5}
                textAnchor="middle"
                fill="#0B0D10"
                fontSize={7.5}
                fontFamily="monospace"
                fontWeight={800}
              >
                {robot.id.replace('RB-', '')}
              </text>
              <text
                y={-15}
                textAnchor="middle"
                fill="#E2E8F0"
                fontSize={8.5}
                fontFamily="monospace"
                fontWeight={700}
              >
                {robot.id}
              </text>
              <title>
                {`${robot.id} | State: ${robot.status} | Interlock: ${robot.safety_interlock} | Node: ${
                  robot.current_node
                } | Task: ${robot.current_task_id || 'None'}`}
              </title>
            </g>
          )
        })}
      </svg>

      {/* Legend */}
      <div className="mt-2 flex flex-wrap items-center gap-4 border-t border-[#232936] px-2 pt-2 text-[11px] text-slate-300">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#22C55E]" /> Idle
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#38BDF8]" /> Moving
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#A855F7]" /> Lifting / Transporting
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#EAB308]" /> Waiting for Lock
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#EF4444]" /> Fault / E-Stop
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#64748B]" /> Offline
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-1.5 w-4 rounded bg-[#A3E635]" /> Reserved Segment
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-1.5 w-4 rounded bg-[#EF4444]" /> Needs Reconciliation
        </span>
      </div>
    </div>
  )
}
