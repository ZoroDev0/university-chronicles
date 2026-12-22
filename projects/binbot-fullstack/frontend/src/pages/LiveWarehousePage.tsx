import React, { useEffect, useState } from 'react'
import {
  AlertTriangle,
  Pause,
  Play,
  ShieldAlert,
  StepForward,
  UserPlus,
  Wrench,
} from 'lucide-react'
import { api } from '@/api/client'
import { WarehouseMapSVG } from '@/components/WarehouseMapSVG'
import { Badge, Button, Card, CardHeader } from '@/components/ui/primitives'
import { formatTimestamp, getRobotVisualColor } from '@/lib/utils'
import type { AisleSegment, RobotEvent, SimulationStatus, WarehouseMapData } from '@/types/binbot'

interface Props {
  mapData: WarehouseMapData | null
  simulation: SimulationStatus | null
  onRefresh: () => Promise<void>
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void
}

export const LiveWarehousePage: React.FC<Props> = ({
  mapData,
  simulation,
  onRefresh,
  onNotify,
}) => {
  const [selectedRobotId, setSelectedRobotId] = useState<string>('RB-001')
  const [selectedSegment, setSelectedSegment] = useState<AisleSegment | null>(null)
  const [robotEvents, setRobotEvents] = useState<RobotEvent[]>([])
  const [walkwayChoice, setWalkwayChoice] = useState<string>('W-01')
  const [faultChoice, setFaultChoice] = useState<string>('ROBOT_OFFLINE')
  const [busy, setBusy] = useState<boolean>(false)

  const selectedRobot = mapData?.active_robots.find((r) => r.id === selectedRobotId) || mapData?.active_robots[0]

  useEffect(() => {
    if (!selectedRobot) return
    api
      .getRobotEvents(selectedRobot.id, 6)
      .then(setRobotEvents)
      .catch(() => {})
  }, [selectedRobot?.id, selectedRobot?.status, selectedRobot?.last_seen])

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

  if (!mapData) {
    return <div className="p-6 text-sm text-slate-400">Loading warehouse floor topology...</div>
  }

  const visual = selectedRobot ? getRobotVisualColor(selectedRobot) : null

  return (
    <div className="space-y-4">
      {/* Control Strip */}
      <Card className="p-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {simulation?.is_running && !simulation.is_paused ? (
              <Button
                variant="warning"
                disabled={busy}
                onClick={() =>
                  runAction(async () => {
                    await api.pauseSimulation()
                    onNotify('info', 'Simulation paused.')
                  })
                }
              >
                <Pause className="h-3.5 w-3.5" /> Pause
              </Button>
            ) : (
              <Button
                variant="primary"
                disabled={busy}
                onClick={() =>
                  runAction(async () => {
                    await api.startSimulation()
                    onNotify('success', 'Simulation running.')
                  })
                }
              >
                <Play className="h-3.5 w-3.5" /> Resume / Start
              </Button>
            )}
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() =>
                runAction(async () => {
                  await api.stepSimulation(1)
                  onNotify('info', 'Executed 1 deterministic simulation tick.')
                })
              }
            >
              <StepForward className="h-3.5 w-3.5" /> Step Tick
            </Button>

            <div className="mx-1 h-5 w-px bg-[#232936]" />

            <select
              value={walkwayChoice}
              onChange={(e) => setWalkwayChoice(e.target.value)}
              className="rounded-md border border-[#2E3647] bg-[#171B23] px-2.5 py-1.5 text-xs text-slate-200"
              aria-label="Select walkway"
            >
              {mapData.walkways.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.id} ({w.label})
                </option>
              ))}
            </select>

            <Button
              variant="secondary"
              disabled={busy}
              onClick={() =>
                runAction(async () => {
                  await api.updatePicker('HP-001', {
                    current_location: walkwayChoice,
                    in_crossing_zone: true,
                    status: 'CROSSING',
                  })
                  onNotify('info', `Placed HP-001 on walkway ${walkwayChoice}.`)
                })
              }
            >
              <UserPlus className="h-3.5 w-3.5" /> Add Human to Walkway
            </Button>

            <Button
              variant="danger"
              disabled={busy}
              onClick={() =>
                runAction(async () => {
                  const res = await api.triggerHumanCrossing({
                    robot_id: selectedRobot?.id || null,
                    picker_ids: ['HP-001'],
                    walkway_id: walkwayChoice,
                    distance_mm: 400,
                  })
                  const lat = res.events[0]?.measured_latency_ms
                  onNotify(
                    'error',
                    `E-STOP triggered on ${selectedRobot?.id || 'fleet'} (detection_to_stop_command_latency=${lat} ms).`
                  )
                })
              }
            >
              <ShieldAlert className="h-3.5 w-3.5" /> Trigger Human Crossing
            </Button>
          </div>

          {/* Demo Scenarios Launcher */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Demo Scenarios:
            </span>
            {[1, 2, 3, 4, 5].map((id) => (
              <Button
                key={id}
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={() =>
                  runAction(async () => {
                    const res = await api.runScenario(id)
                    onNotify('info', `Scenario ${res.scenario_id} (${res.name}): ${res.summary}`)
                  })
                }
              >
                S{id}
              </Button>
            ))}
          </div>
        </div>
      </Card>

      {/* Main Map + Inspector Grid */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <Card>
            <CardHeader
              title="Live 2D Warehouse Floor Map"
              subtitle="Click any robot marker or aisle segment to inspect live backend state"
              action={
                <Badge className="border-lime-500/40 bg-lime-950/50 text-lime-300">
                  {mapData.active_robots.length} Active / 120 Total
                </Badge>
              }
            />
            <div className="p-3">
              <WarehouseMapSVG
                mapData={mapData}
                selectedRobotId={selectedRobot?.id || null}
                onSelectRobot={setSelectedRobotId}
                onSelectSegment={setSelectedSegment}
              />
            </div>
          </Card>
        </div>

        {/* Right Inspector Column */}
        <div className="space-y-4 xl:col-span-4">
          <Card>
            <CardHeader
              title="Selected Robot Inspector"
              subtitle="Live telemetry from backend database"
              action={
                <select
                  value={selectedRobot?.id || ''}
                  onChange={(e) => setSelectedRobotId(e.target.value)}
                  className="rounded border border-[#2E3647] bg-[#171B23] px-2 py-1 font-mono text-xs text-slate-200"
                  aria-label="Select robot"
                >
                  {mapData.active_robots.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.id}
                    </option>
                  ))}
                </select>
              }
            />
            {selectedRobot && visual ? (
              <div className="space-y-3 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-base font-bold text-slate-100">
                    {selectedRobot.id}
                  </span>
                  <Badge className={visual.badgeClass}>{visual.label}</Badge>
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-md border border-[#232936] bg-[#0B0D10] p-3 font-mono text-[11px]">
                  <div>
                    <div className="text-slate-500">Operational State</div>
                    <div className="text-slate-100">{selectedRobot.status}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Safety Interlock</div>
                    <div
                      className={
                        selectedRobot.safety_interlock === 'CLEAR'
                          ? 'text-emerald-400'
                          : 'text-red-400 font-bold'
                      }
                    >
                      {selectedRobot.safety_interlock}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Position</div>
                    <div className="text-slate-100">
                      {selectedRobot.current_node} ({selectedRobot.x_position}, {selectedRobot.y_position})
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Battery</div>
                    <div className="text-slate-100">{selectedRobot.battery.toFixed(1)}%</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Assigned Task</div>
                    <div className="text-lime-400">{selectedRobot.current_task_id || 'None'}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Segment Lock</div>
                    <div className="text-sky-400">
                      {selectedRobot.current_segment_id ||
                        (selectedRobot.waiting_for_segment_id
                          ? `WAIT: ${selectedRobot.waiting_for_segment_id}`
                          : 'None')}
                    </div>
                  </div>
                </div>

                {/* Fault Injection & Recovery Controls */}
                <div className="space-y-2 border-t border-[#232936] pt-3">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    Direct Robot Controls
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={faultChoice}
                      onChange={(e) => setFaultChoice(e.target.value)}
                      className="flex-1 rounded border border-[#2E3647] bg-[#171B23] px-2 py-1 text-xs text-slate-200"
                    >
                      <option value="ROBOT_OFFLINE">Robot Offline</option>
                      <option value="COMM_TIMEOUT">Comm Timeout</option>
                      <option value="BATTERY_CRITICAL">Battery Critical</option>
                      <option value="MOTOR_FAILURE">Motor Failure</option>
                      <option value="INVALID_SENSOR_DATA">Invalid Sensor Data</option>
                      <option value="TASK_INTERRUPTION">Task Interruption</option>
                    </select>
                    <Button
                      variant="danger"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        runAction(async () => {
                          await api.faultRobot(selectedRobot.id, faultChoice, 'Injected from Live Map')
                          onNotify('error', `Injected ${faultChoice} on ${selectedRobot.id}.`)
                        })
                      }
                    >
                      <AlertTriangle className="h-3.5 w-3.5" /> Inject Fault
                    </Button>
                  </div>

                  {selectedRobot.status === 'Fault' && (
                    <Button
                      variant="primary"
                      className="w-full"
                      disabled={busy}
                      onClick={() =>
                        runAction(async () => {
                          const res = await api.recoverRobot(selectedRobot.id)
                          onNotify('success', res.message)
                        })
                      }
                    >
                      <Wrench className="h-3.5 w-3.5" /> Run Safe Recovery Checks
                    </Button>
                  )}
                </div>

                {/* Last Events */}
                <div className="border-t border-[#232936] pt-3">
                  <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    Recent Events ({selectedRobot.id})
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {robotEvents.length === 0 ? (
                      <div className="text-slate-500">No events recorded yet.</div>
                    ) : (
                      robotEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className="rounded border border-[#1F2532] bg-[#0B0D10] p-2 text-[11px]"
                        >
                          <div className="flex justify-between font-mono">
                            <span className={ev.accepted ? 'text-lime-400' : 'text-red-400'}>
                              {ev.previous_state} → {ev.new_state}
                            </span>
                            <span className="text-slate-500">{formatTimestamp(ev.timestamp)}</span>
                          </div>
                          <div className="mt-0.5 text-slate-300">{ev.description}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 text-xs text-slate-400">Select a robot on the map.</div>
            )}
          </Card>

          {selectedSegment && (
            <Card>
              <CardHeader
                title={`Aisle Segment ${selectedSegment.id}`}
                subtitle={`${selectedSegment.start_node} ↔ ${selectedSegment.end_node}`}
              />
              <div className="space-y-2 p-4 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-400">Status</span>
                  <span className="text-slate-100">{selectedSegment.status}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Reserved By</span>
                  <span className="text-lime-400">{selectedSegment.reserved_by || 'None'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Occupied By</span>
                  <span className="text-sky-400">{selectedSegment.occupied_by || 'None'}</span>
                </div>
                {selectedSegment.status === 'RECONCILIATION_REQUIRED' && (
                  <Button
                    variant="warning"
                    className="mt-2 w-full"
                    disabled={busy}
                    onClick={() =>
                      runAction(async () => {
                        await api.reconcileSegment(selectedSegment.id)
                        onNotify('success', `Segment ${selectedSegment.id} reconciled and cleared.`)
                        setSelectedSegment(null)
                      })
                    }
                  >
                    Confirm Clearance &amp; Reconcile Segment
                  </Button>
                )}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
