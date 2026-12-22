import { render, screen, fireEvent } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { WarehouseMapSVG } from '@/components/WarehouseMapSVG'
import { getRobotVisualColor, formatSimTime } from '@/lib/utils'
import type { Robot, WarehouseMapData } from '@/types/binbot'

const sampleRobot: Robot = {
  id: 'RB-001',
  name: 'BinBot Unit 001',
  status: 'Moving',
  safety_interlock: 'CLEAR',
  x_position: 1,
  y_position: 0,
  current_node: 'N-1-0',
  target_node: 'N-4-0',
  speed_mps: 1.5,
  battery: 95,
  current_task_id: 'TSK-0001',
  current_segment_id: 'A-01',
  waiting_for_segment_id: null,
  is_online: true,
  is_active_in_sim: true,
  last_seen: '2026-12-15T05:00:00Z',
  created_at: '2026-12-15T05:00:00Z',
}

const sampleMap: WarehouseMapData = {
  grid_width: 10,
  grid_height: 7,
  nodes: [
    { id: 'N-0-0', x: 0, y: 0, kind: 'aisle' },
    { id: 'N-1-0', x: 1, y: 0, kind: 'pickup' },
  ],
  racks: [{ id: 'R-11', x: 1, y: 1, width: 2, height: 1 }],
  pickup_stations: [{ id: 'P-01', label: 'Pickup 1', node_id: 'N-1-0', x: 1, y: 0 }],
  delivery_stations: [{ id: 'D-01', label: 'Delivery 1', node_id: 'N-1-6', x: 1, y: 6 }],
  walkways: [{ id: 'W-01', label: 'Walkway 1', node_id: 'N-3-4', x: 3, y: 4 }],
  segments: [
    {
      id: 'A-01',
      start_node: 'N-0-0',
      end_node: 'N-1-0',
      reserved_by: 'RB-001',
      occupied_by: 'RB-001',
      status: 'OCCUPIED',
      direction: 'BIDIRECTIONAL',
      is_walkway_crossing: false,
      reserved_at: '2026-12-15T05:00:00Z',
      updated_at: '2026-12-15T05:00:00Z',
    },
  ],
  active_robots: [sampleRobot],
  visible_pickers: [],
}

describe('BinBot Frontend Components & Visual Conventions', () => {
  it('renders interactive SVG warehouse map with robot and station markers', () => {
    const onSelect = vi.fn()
    render(
      <WarehouseMapSVG
        mapData={sampleMap}
        selectedRobotId="RB-001"
        onSelectRobot={onSelect}
      />
    )
    expect(screen.getByRole('img', { name: /warehouse floor map/i })).toBeTruthy()
    const robotLabel = screen.getByText('RB-001')
    expect(robotLabel).toBeTruthy()
    fireEvent.click(robotLabel)
    expect(onSelect).toHaveBeenCalledWith('RB-001')
  })

  it('maps robot states and safety interlock to canonical color conventions', () => {
    expect(getRobotVisualColor({ ...sampleRobot, status: 'Idle' }).hex).toBe('#22C55E')
    expect(getRobotVisualColor({ ...sampleRobot, status: 'Moving' }).hex).toBe('#38BDF8')
    expect(getRobotVisualColor({ ...sampleRobot, status: 'Transporting' }).hex).toBe('#A855F7')
    expect(getRobotVisualColor({ ...sampleRobot, waiting_for_segment_id: 'A-01' }).hex).toBe('#EAB308')
    expect(getRobotVisualColor({ ...sampleRobot, safety_interlock: 'STOPPED' }).hex).toBe('#EF4444')
    expect(getRobotVisualColor({ ...sampleRobot, is_online: false }).hex).toBe('#64748B')
  })

  it('formats simulated elapsed time accurately', () => {
    expect(formatSimTime(0)).toBe('00:00:00')
    expect(formatSimTime(3665)).toBe('01:01:05')
  })
})
