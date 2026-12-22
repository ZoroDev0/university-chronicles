import React, { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  Compass,
  Crosshair,
  Minus,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Tag,
  Wrench,
  X,
} from 'lucide-react'
import { api } from '@/api/client'
import { gridToWorld } from '@/components/warehouse3d/WarehouseAssets3D'
import { WarehouseScene3D, type CameraCommand } from '@/components/warehouse3d/WarehouseScene3D'
import { ConfirmDialog } from '@/components/ui/primitives'
import { getRobotVisualColor } from '@/lib/utils'
import type {
  AisleSegment,
  HumanPicker,
  OverviewData,
  Robot,
  SimulationStatus,
  Task,
  WarehouseMapData,
} from '@/types/binbot'

interface Props {
  mapData: WarehouseMapData
  overview: OverviewData | null
  simulation: SimulationStatus | null
  tasks: Task[]
  searchQuery: string
  onRefresh: () => Promise<void>
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void
}

export const Warehouse3DExperience: React.FC<Props> = ({
  mapData,
  overview,
  tasks,
  searchQuery,
  onRefresh,
  onNotify,
}) => {
  const [selectedRobotId, setSelectedRobotId] = useState<string | null>(null)
  const [selectedSegment, setSelectedSegment] = useState<AisleSegment | null>(null)
  const [selectedPicker, setSelectedPicker] = useState<HumanPicker | null>(null)
  const [bottomTab, setBottomTab] = useState<'robots' | 'tasks' | 'segments' | 'safety'>('robots')
  const [showLabels, setShowLabels] = useState<boolean>(true)
  const [followSelected, setFollowSelected] = useState<boolean>(false)
  const [cameraCommand, setCameraCommand] = useState<CameraCommand | null>(null)
  const [confirmSafetyReset, setConfirmSafetyReset] = useState<boolean>(false)
  const [busy, setBusy] = useState<boolean>(false)

  const selectedRobot: Robot | undefined = useMemo(
    () => mapData.active_robots.find((r) => r.id === selectedRobotId),
    [mapData.active_robots, selectedRobotId]
  )

  const liveSelectedSegment = useMemo(
    () =>
      selectedSegment
        ? mapData.segments.find((s) => s.id === selectedSegment.id) || selectedSegment
        : null,
    [mapData.segments, selectedSegment]
  )

  const activeTask = useMemo(() => {
    if (selectedRobot?.current_task_id) {
      return tasks.find((t) => t.id === selectedRobot.current_task_id) || tasks[0]
    }
    return tasks.find((t) => t.status === 'in_progress' || t.status === 'assigned') || tasks[0]
  }, [tasks, selectedRobot])

  const sendCam = (type: CameraCommand['type'], target?: [number, number, number]) => {
    setCameraCommand({ type, target, nonce: Date.now() })
  }

  const focusRobot = (robot: Robot) => {
    setSelectedRobotId(robot.id)
    setSelectedSegment(null)
    setSelectedPicker(null)
    sendCam('focus', gridToWorld(robot.x_position, robot.y_position))
  }

  const focusSegment = (seg: AisleSegment) => {
    setSelectedSegment(seg)
    setSelectedRobotId(null)
    setSelectedPicker(null)
    const u = mapData.nodes.find((n) => n.id === seg.start_node)
    const v = mapData.nodes.find((n) => n.id === seg.end_node)
    if (u && v) {
      sendCam('focus', gridToWorld((u.x + v.x) / 2, (u.y + v.y) / 2))
    }
  }

  const focusPicker = (picker: HumanPicker) => {
    setSelectedPicker(picker)
    setSelectedRobotId(null)
    setSelectedSegment(null)
    sendCam('focus', gridToWorld(picker.x_position, picker.y_position))
  }

  const runAction = async (fn: () => Promise<void>) => {
    setBusy(true)
    try {
      await fn()
      await onRefresh()
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Action failed')
    } finally {
      setBusy(false)
    }
  }

  // Search filtering for bottom-right table
  const q = searchQuery.trim().toLowerCase()
  const filteredRobots = mapData.active_robots.filter(
    (r) => !q || r.id.toLowerCase().includes(q) || r.status.toLowerCase().includes(q)
  )
  const filteredTasks = tasks.filter(
    (t) =>
      !q ||
      t.id.toLowerCase().includes(q) ||
      t.pickup_location.toLowerCase().includes(q) ||
      t.delivery_location.toLowerCase().includes(q) ||
      t.status.toLowerCase().includes(q)
  )
  const highlightedSegments = mapData.segments.filter(
    (s) =>
      (q ? s.id.toLowerCase().includes(q) || s.status.toLowerCase().includes(q) : s.status !== 'AVAILABLE' || s.id === 'A-01')
  )

  // Stepper stage index for bottom-left Task Tracking card
  const getTaskStageIndex = (t: Task | undefined, r: Robot | undefined) => {
    if (!t) return 0
    if (t.status === 'completed') return 4
    if (t.status === 'queued') return 0
    if (t.status === 'assigned') return 1
    if (r?.status === 'Transporting' || r?.status === 'Delivering') return 3
    if (t.status === 'in_progress') return 2
    return 1
  }
  const stageIdx = getTaskStageIndex(activeTask, selectedRobot)
  const stages = ['Queued', 'Assigned', 'Picking', 'Transporting', 'Delivered']

  const vetoActive = Boolean(overview?.safety_and_faults.safety_veto_active)

  return (
    <div className="relative h-full w-full overflow-hidden select-none">
      {/* FULL-BLEED 3D GAME WORLD */}
      <WarehouseScene3D
        mapData={mapData}
        selectedRobotId={selectedRobotId}
        selectedSegmentId={liveSelectedSegment?.id || null}
        showLabels={showLabels}
        followSelected={followSelected}
        cameraCommand={cameraCommand}
        onSelectRobot={(rid) => {
          const r = mapData.active_robots.find((x) => x.id === rid)
          if (r) focusRobot(r)
        }}
        onSelectSegment={focusSegment}
        onSelectPicker={focusPicker}
        onClearSelection={() => {
          setSelectedRobotId(null)
          setSelectedSegment(null)
          setSelectedPicker(null)
          setFollowSelected(false)
        }}
      />

      {/* TOP-LEFT 3 FLOATING KPI CARDS (WareTrack Style) */}
      <div className="pointer-events-none absolute left-4 top-4 z-10 flex flex-wrap gap-3">
        <div className="pointer-events-auto w-44 rounded-2xl border border-slate-200/90 bg-white/92 p-3.5 shadow-lg backdrop-blur-md">
          <div className="text-[11px] font-medium text-slate-500">Robot fleet</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-slate-900">
              {overview?.fleet.total_robots ?? 120}
            </span>
            <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
              {overview?.fleet.active_simulation_robots ?? 3} active
            </span>
          </div>
          <div className="mt-1 text-[10px] text-slate-400">
            {overview?.fleet.idle_robots ?? 0} idle · {overview?.fleet.moving_robots ?? 0} moving
          </div>
        </div>

        <div className="pointer-events-auto w-44 rounded-2xl border border-slate-200/90 bg-white/92 p-3.5 shadow-lg backdrop-blur-md">
          <div className="text-[11px] font-medium text-slate-500">Completed picks</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-slate-900">
              {overview?.tasks.completed_picks ?? 0}
            </span>
            <span className="rounded-full bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
              {overview?.tasks.active_tasks ?? 0} active
            </span>
          </div>
          <div className="mt-1 text-[10px] text-slate-400">
            {overview?.fleet.human_pickers ?? 200} pickers · {overview?.tasks.pending_picks ?? 0} queued
          </div>
        </div>

        <div className="pointer-events-auto w-48 rounded-2xl border border-slate-200/90 bg-white/92 p-3.5 shadow-lg backdrop-blur-md">
          <div className="text-[11px] font-medium text-slate-500">Picks / hr (target 900)</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-slate-900">
              {overview?.throughput.actual_picks_per_hour !== null &&
              overview?.throughput.actual_picks_per_hour !== undefined
                ? overview.throughput.actual_picks_per_hour.toFixed(0)
                : '—'}
            </span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                (overview?.fleet.emergency_stops ?? 0) > 0 || (overview?.fleet.faulted_robots ?? 0) > 0
                  ? 'bg-red-100 text-red-700'
                  : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {(overview?.fleet.emergency_stops ?? 0) + (overview?.fleet.faulted_robots ?? 0) > 0
                ? `${overview?.fleet.emergency_stops} E-Stop · ${overview?.fleet.faulted_robots} Fault`
                : 'Safety Clear'}
            </span>
          </div>
          <div className="mt-1 text-[10px] text-slate-400">
            Idealized stop budget: 267 ms
          </div>
        </div>
      </div>

      {/* RIGHT-CENTER VERTICAL CAMERA TOOLBAR (WareTrack Style) */}
      <div className="absolute right-[344px] top-1/2 z-10 hidden -translate-y-1/2 flex-col gap-1 rounded-2xl border border-slate-200/90 bg-white/92 p-1.5 shadow-lg backdrop-blur-md lg:flex">
        <button
          onClick={() => sendCam('zoomIn')}
          title="Zoom In"
          className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 hover:text-blue-600"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          onClick={() => sendCam('zoomOut')}
          title="Zoom Out"
          className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 hover:text-blue-600"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          onClick={() => {
            setFollowSelected(false)
            sendCam('reset')
          }}
          title="Reset Isometric Camera"
          className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 hover:text-blue-600"
        >
          <Compass className="h-4 w-4" />
        </button>
        <div className="mx-1 h-px bg-slate-200" />
        <button
          onClick={() => setFollowSelected((v) => !v)}
          title="Follow Selected Robot"
          className={`rounded-xl p-2 ${
            followSelected ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Crosshair className="h-4 w-4" />
        </button>
        <button
          onClick={() => setShowLabels((v) => !v)}
          title="Toggle 3D Labels"
          className={`rounded-xl p-2 ${
            showLabels ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Tag className="h-4 w-4" />
        </button>
        <button
          onClick={() =>
            runAction(async () => {
              await api.setSafetyVeto(!vetoActive, vetoActive ? 'Veto lifted from 3D HUD' : 'Emergency Veto from 3D HUD')
              onNotify(vetoActive ? 'success' : 'error', vetoActive ? 'Safety Officer veto lifted.' : 'SAFETY OFFICER VETO ACTIVE — Fleet halted.')
            })
          }
          title={vetoActive ? 'Lift Safety Officer Veto' : 'Activate Safety Officer Global Veto'}
          className={`rounded-xl p-2 ${
            vetoActive
              ? 'bg-red-600 text-white animate-pulse'
              : 'text-red-500 hover:bg-red-50'
          }`}
        >
          {vetoActive ? <ShieldCheck className="h-4 w-4" /> : <ShieldAlert className="h-4 w-4" />}
        </button>
      </div>

      {/* RIGHT FLOATING INSPECTOR CARD (WareTrack Style) */}
      <div className="absolute right-4 top-4 z-10 w-[316px] max-h-[calc(100%-255px)] overflow-y-auto rounded-2xl border border-slate-200/90 bg-white/94 p-4 text-slate-800 shadow-xl backdrop-blur-md">
        {selectedRobot ? (
          <div className="space-y-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm"
                  style={{ backgroundColor: getRobotVisualColor(selectedRobot).hex }}
                >
                  <Box className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    AMR UNIT · WH-01
                  </div>
                  <div className="font-mono text-base font-bold text-slate-900">
                    {selectedRobot.id}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setSelectedRobotId(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <span
                className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                style={{ backgroundColor: getRobotVisualColor(selectedRobot).hex }}
              >
                {selectedRobot.status}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                  selectedRobot.safety_interlock === 'CLEAR'
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-red-100 text-red-700'
                }`}
              >
                Interlock: {selectedRobot.safety_interlock}
              </span>
            </div>

            {/* Battery Bar */}
            <div>
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>Battery</span>
                <span className="font-mono font-semibold text-slate-800">
                  {selectedRobot.battery.toFixed(0)}%
                </span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${selectedRobot.battery}%` }}
                />
              </div>
            </div>

            <div className="divide-y divide-slate-100 text-xs">
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Current Node</span>
                <span className="font-mono font-semibold text-slate-900">{selectedRobot.current_node}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Assigned Task</span>
                <span className="font-mono font-semibold text-blue-600">
                  {selectedRobot.current_task_id || 'Idle'}
                </span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Speed</span>
                <span className="font-mono font-semibold text-slate-900">
                  {selectedRobot.speed_mps.toFixed(1)} m/s
                </span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Aisle Segment</span>
                <span className="font-mono font-semibold text-slate-900">
                  {selectedRobot.current_segment_id ||
                    (selectedRobot.waiting_for_segment_id
                      ? `Wait ${selectedRobot.waiting_for_segment_id}`
                      : 'None')}
                </span>
              </div>
            </div>

            {/* Direct Robot Control Buttons */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                disabled={busy}
                onClick={() =>
                  runAction(async () => {
                    const res = await api.triggerHumanCrossing({
                      robot_id: selectedRobot.id,
                      picker_ids: ['HP-001'],
                      walkway_id: 'W-01',
                      distance_mm: 400,
                    })
                    onNotify(
                      'error',
                      `E-STOP on ${selectedRobot.id} (latency=${res.events[0]?.measured_latency_ms} ms).`
                    )
                  })
                }
                className="flex items-center justify-center gap-1 rounded-xl bg-orange-500 px-2.5 py-2 text-[11px] font-semibold text-white shadow-sm hover:bg-orange-600 disabled:opacity-50"
              >
                <ShieldAlert className="h-3.5 w-3.5" /> Crossing Stop
              </button>
              {selectedRobot.status !== 'Fault' ? (
                <button
                  disabled={busy}
                  onClick={() =>
                    runAction(async () => {
                      await api.faultRobot(selectedRobot.id, 'ROBOT_OFFLINE', 'Injected from 3D Inspector')
                      onNotify('error', `Fault injected on ${selectedRobot.id}.`)
                    })
                  }
                  className="flex items-center justify-center gap-1 rounded-xl bg-red-600 px-2.5 py-2 text-[11px] font-semibold text-white shadow-sm hover:bg-red-700 disabled:opacity-50"
                >
                  <AlertTriangle className="h-3.5 w-3.5" /> Inject Fault
                </button>
              ) : (
                <button
                  disabled={busy}
                  onClick={() =>
                    runAction(async () => {
                      const res = await api.recoverRobot(selectedRobot.id)
                      onNotify('success', res.message)
                    })
                  }
                  className="flex items-center justify-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-2 text-[11px] font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                >
                  <Wrench className="h-3.5 w-3.5" /> Recover
                </button>
              )}
            </div>

            {selectedRobot.safety_interlock !== 'CLEAR' && (
              <button
                disabled={busy}
                onClick={() => setConfirmSafetyReset(true)}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Clear Crossing &amp; Reset Interlock
              </button>
            )}
          </div>
        ) : liveSelectedSegment ? (
          <div className="space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  AISLE SEGMENT · WH-01
                </div>
                <div className="font-mono text-base font-bold text-slate-900">
                  {liveSelectedSegment.id}
                </div>
              </div>
              <button
                onClick={() => setSelectedSegment(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Endpoints</span>
                <span className="font-mono font-semibold">
                  {liveSelectedSegment.start_node} ↔ {liveSelectedSegment.end_node}
                </span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Status</span>
                <span className="font-mono font-bold text-blue-600">{liveSelectedSegment.status}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Reserved By</span>
                <span className="font-mono font-semibold">{liveSelectedSegment.reserved_by || 'None'}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Occupied By</span>
                <span className="font-mono font-semibold">{liveSelectedSegment.occupied_by || 'None'}</span>
              </div>
            </div>
            {liveSelectedSegment.status === 'RECONCILIATION_REQUIRED' && (
              <button
                disabled={busy}
                onClick={() =>
                  runAction(async () => {
                    await api.reconcileSegment(liveSelectedSegment.id)
                    onNotify('success', `Segment ${liveSelectedSegment.id} reconciled & cleared.`)
                  })
                }
                className="w-full rounded-xl bg-amber-500 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-600"
              >
                Confirm Physical Clearance
              </button>
            )}
          </div>
        ) : selectedPicker ? (
          <div className="space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  HUMAN PICKER · SAFETY ZONE
                </div>
                <div className="font-mono text-base font-bold text-slate-900">
                  {selectedPicker.id} ({selectedPicker.name})
                </div>
              </div>
              <button
                onClick={() => setSelectedPicker(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="text-xs text-slate-600">
              Location: <strong className="font-mono">{selectedPicker.current_location}</strong> · Status:{' '}
              <strong className="font-mono">{selectedPicker.status}</strong>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                disabled={busy}
                onClick={() =>
                  runAction(async () => {
                    await api.triggerHumanCrossing({
                      picker_ids: [selectedPicker.id],
                      walkway_id: selectedPicker.current_location,
                      distance_mm: 400,
                    })
                    onNotify('error', `Crossing triggered for ${selectedPicker.id}; robots stopped.`)
                  })
                }
                className="rounded-xl bg-red-600 px-2.5 py-2 text-[11px] font-semibold text-white hover:bg-red-700"
              >
                Trigger Crossing
              </button>
              <button
                disabled={busy}
                onClick={() =>
                  runAction(async () => {
                    await api.clearCrossing()
                    onNotify('info', 'Crossing zones cleared.')
                  })
                }
                className="rounded-xl bg-emerald-600 px-2.5 py-2 text-[11px] font-semibold text-white hover:bg-emerald-700"
              >
                Clear Walkway
              </button>
            </div>
          </div>
        ) : (
          /* DEFAULT HUB SUMMARY CARD (Matches Riverside Hub card in video!) */
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  FULFILMENT HUB · WH-01
                </div>
                <div className="text-base font-bold text-slate-900">BinBot Central Hub</div>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  vetoActive
                    ? 'bg-red-100 text-red-700'
                    : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                {vetoActive ? 'Veto Halt' : 'Operational'}
              </span>
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>Active Commissioning Fleet</span>
                <span className="font-mono font-semibold text-slate-800">
                  {overview?.fleet.active_simulation_robots ?? 3} / {overview?.fleet.total_robots ?? 120}
                </span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all"
                  style={{
                    width: `${Math.max(
                      4,
                      ((overview?.fleet.active_simulation_robots ?? 3) /
                        (overview?.fleet.total_robots ?? 120)) *
                        100
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                <div className="text-[10px] text-slate-500">Aisle utilization</div>
                <div className="font-mono text-sm font-bold text-slate-900">
                  {overview?.warehouse.aisle_utilization_pct ?? 0}%
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                <div className="text-[10px] text-slate-500">Availability</div>
                <div className="font-mono text-sm font-bold text-emerald-600">
                  {overview?.fleet.robot_availability_pct ?? 100}%
                </div>
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-[11px] font-semibold text-slate-500">Active Robots</div>
              <div className="space-y-1.5">
                {mapData.active_robots.slice(0, 5).map((r) => {
                  const vis = getRobotVisualColor(r)
                  return (
                    <button
                      key={r.id}
                      onClick={() => focusRobot(r)}
                      className="flex w-full items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 px-2.5 py-2 text-left text-xs hover:border-blue-200 hover:bg-blue-50/50"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: vis.hex }}
                        />
                        <span className="font-mono font-bold text-slate-900">{r.id}</span>
                        <span className="text-[11px] text-slate-500">{r.current_node}</span>
                      </div>
                      <span className="font-mono text-[10px] font-semibold text-slate-700">
                        {vis.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM-LEFT TASK TRACKING & DEMO SCENARIO CARD (Matches Shipment Tracking card!) */}
      <div className="absolute bottom-4 left-4 z-10 hidden w-[520px] max-w-[calc(100%-360px)] rounded-2xl border border-slate-200/90 bg-white/94 p-4 text-slate-800 shadow-xl backdrop-blur-md md:block">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-900">
              Live Task Tracking {activeTask ? `· ${activeTask.id}` : ''}
            </div>
            <div className="text-[11px] text-slate-500">
              {activeTask
                ? `Route ${activeTask.pickup_location} → ${activeTask.delivery_location} · Robot ${activeTask.robot_id || 'Queued'}`
                : 'Click Start or load a demo scenario'}
            </div>
          </div>
          <div className="flex items-center gap-1">
            {[
              { id: 1, label: 'S1 Normal' },
              { id: 2, label: 'S2 Lock' },
              { id: 3, label: 'S3 Stop' },
              { id: 4, label: 'S4 Fault' },
              { id: 5, label: 'S5 Trial' },
            ].map((sc) => (
              <button
                key={sc.id}
                disabled={busy}
                onClick={() =>
                  runAction(async () => {
                    const res = await api.runScenario(sc.id)
                    onNotify('info', `Scenario ${res.scenario_id}: ${res.summary}`)
                  })
                }
                className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-700 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700"
              >
                {sc.label}
              </button>
            ))}
          </div>
        </div>

        {/* 5-Stage Visual Stepper */}
        <div className="mt-3.5 flex items-center justify-between">
          {stages.map((label, idx) => {
            const done = idx <= stageIdx
            return (
              <React.Fragment key={label}>
                <div className="flex flex-col items-center">
                  <div
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold transition-colors ${
                      done ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : idx + 1}
                  </div>
                  <span
                    className={`mt-1 text-[10px] font-medium ${
                      done ? 'text-slate-800' : 'text-slate-400'
                    }`}
                  >
                    {label}
                  </span>
                </div>
                {idx < stages.length - 1 && (
                  <div
                    className={`mb-4 h-0.5 flex-1 mx-1 rounded ${
                      idx < stageIdx ? 'bg-blue-600' : 'bg-slate-200'
                    }`}
                  />
                )}
              </React.Fragment>
            )
          })}
        </div>
      </div>

      {/* BOTTOM-RIGHT TABBED OPERATIONS CARD (Matches Docks | Forklifts | Trucks card!) */}
      <div className="absolute bottom-4 right-4 z-10 w-[340px] max-w-[calc(100vw-32px)] rounded-2xl border border-slate-200/90 bg-white/94 text-slate-800 shadow-xl backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-slate-100 px-3 pt-2.5">
          <div className="flex gap-1">
            {[
              { id: 'robots', label: `Robots (${mapData.active_robots.length})` },
              { id: 'tasks', label: `Tasks (${tasks.length})` },
              { id: 'segments', label: `Locks (${highlightedSegments.length})` },
              { id: 'safety', label: 'Safety' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setBottomTab(t.id as typeof bottomTab)}
                className={`border-b-2 px-2 pb-2 text-[11px] font-semibold transition-colors ${
                  bottomTab === t.id
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <span className="pb-2 text-[10px] font-medium text-slate-400">WH-01</span>
        </div>

        <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 px-2 py-1 text-xs">
          {bottomTab === 'robots' &&
            filteredRobots.map((r) => {
              const vis = getRobotVisualColor(r)
              return (
                <button
                  key={r.id}
                  onClick={() => focusRobot(r)}
                  className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left hover:bg-blue-50/60"
                >
                  <div>
                    <div className="font-mono font-bold text-slate-900">{r.id}</div>
                    <div className="text-[10px] text-slate-500">
                      {r.current_task_id || 'No task'} · {r.current_node}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
                      style={{ backgroundColor: vis.hex }}
                    >
                      {vis.label}
                    </span>
                    <span className="font-mono text-[10px] text-slate-500">
                      {r.battery.toFixed(0)}%
                    </span>
                  </div>
                </button>
              )
            })}

          {bottomTab === 'tasks' &&
            filteredTasks.slice(0, 8).map((t) => (
              <div key={t.id} className="flex items-center justify-between px-2 py-2">
                <div>
                  <div className="font-mono font-bold text-slate-900">{t.id}</div>
                  <div className="text-[10px] text-slate-500">
                    {t.pickup_location} → {t.delivery_location} · {t.robot_id || 'Queued'}
                  </div>
                </div>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                  {t.status}
                </span>
              </div>
            ))}

          {bottomTab === 'segments' &&
            highlightedSegments.map((s) => (
              <button
                key={s.id}
                onClick={() => focusSegment(s)}
                className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left hover:bg-blue-50/60"
              >
                <div>
                  <div className="font-mono font-bold text-slate-900">{s.id}</div>
                  <div className="text-[10px] text-slate-500">
                    Owner: {s.occupied_by || s.reserved_by || 'Available'}
                  </div>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                    s.status === 'RECONCILIATION_REQUIRED'
                      ? 'bg-red-100 text-red-700'
                      : s.status === 'OCCUPIED'
                        ? 'bg-sky-100 text-sky-700'
                        : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {s.status}
                </span>
              </button>
            ))}

          {bottomTab === 'safety' && (
            <div className="space-y-2 p-2">
              <div className="text-[11px] text-slate-600">
                1.5 m/s · 400 mm separation → <strong>267 ms</strong> idealized budget.
              </div>
              <div className="flex gap-2">
                <button
                  disabled={busy}
                  onClick={() =>
                    runAction(async () => {
                      await api.triggerHumanCrossing({ walkway_id: 'W-01', picker_ids: ['HP-001'] })
                      onNotify('error', 'Human crossing triggered at W-01; active robots stopped.')
                    })
                  }
                  className="flex-1 rounded-lg bg-red-600 px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-red-700"
                >
                  Trigger Crossing
                </button>
                <button
                  disabled={busy}
                  onClick={() => setConfirmSafetyReset(true)}
                  className="flex-1 rounded-lg bg-blue-600 px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-700"
                >
                  Safety Reset
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmSafetyReset}
        title="Confirm Controlled Safety Reset"
        description="Confirm all human walkways are physically clear before releasing the safety interlock. Unresolved hardware Faults will remain latched."
        confirmLabel="Confirm Reset"
        variant="warning"
        loading={busy}
        onCancel={() => setConfirmSafetyReset(false)}
        onConfirm={() => {
          setConfirmSafetyReset(false)
          runAction(async () => {
            const res = await api.resetSafety({
              confirmed: true,
              clear_walkway_first: true,
              operator_note: 'Confirmed via 3D Control HUD',
            })
            onNotify('success', res.message)
          })
        }}
      />
    </div>
  )
}
