import React, { useEffect, useState } from 'react'
import { AlertOctagon, CheckCircle2, RotateCcw, ShieldAlert, ShieldCheck } from 'lucide-react'
import { api } from '@/api/client'
import { Badge, Button, Card, CardHeader, ConfirmDialog } from '@/components/ui/primitives'
import { formatTimestamp } from '@/lib/utils'
import type { SafetyEvent, SafetyStatusData } from '@/types/binbot'

interface Props {
  onRefreshGlobal: () => Promise<void>
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void
}

export const SafetyCentrePage: React.FC<Props> = ({ onRefreshGlobal, onNotify }) => {
  const [safetyStatus, setSafetyStatus] = useState<SafetyStatusData | null>(null)
  const [events, setEvents] = useState<SafetyEvent[]>([])
  const [targetRobot, setTargetRobot] = useState<string>('RB-001')
  const [walkway, setWalkway] = useState<string>('W-01')
  const [delayMs, setDelayMs] = useState<number>(0)
  const [multiHuman, setMultiHuman] = useState<boolean>(false)
  const [commFail, setCommFail] = useState<boolean>(false)
  const [confirmResetOpen, setConfirmResetOpen] = useState<boolean>(false)
  const [busy, setBusy] = useState<boolean>(false)

  const load = async () => {
    try {
      const [st, ev] = await Promise.all([api.getSafetyStatus(), api.getSafetyEvents(50)])
      setSafetyStatus(st)
      setEvents(ev)
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to load safety data')
    }
  }

  useEffect(() => {
    load()
  }, [])

  const runAction = async (fn: () => Promise<void>) => {
    setBusy(true)
    try {
      await fn()
      await load()
      await onRefreshGlobal()
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Safety operation failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Engineering Limitation Banner */}
      <div className="rounded-lg border border-orange-500/40 bg-orange-950/30 p-4 text-xs text-orange-100">
        <div className="flex items-start gap-3">
          <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-orange-400" />
          <div className="space-y-1">
            <div className="font-semibold text-orange-300">
              Engineering Safety Model &amp; Physical Validation Limitation
            </div>
            <p className="leading-relaxed text-orange-100/90">
              Case-study parameters: robot speed = <strong>1.5 m/s</strong>, specified separation ={' '}
              <strong>400 mm (0.4 m)</strong> → idealized reaction-travel budget ={' '}
              <strong>266.67 ms (~267 ms)</strong>. This budget assumes zero braking distance. Actual
              physical stopping distance is{' '}
              <code className="rounded bg-black/40 px-1 py-0.5 font-mono">
                d_total = v·t_reaction + v²/(2a)
              </code>
              . Measured software latency is strictly labelled{' '}
              <code className="rounded bg-black/40 px-1 py-0.5 font-mono">
                detection_to_stop_command_latency
              </code>{' '}
              and does <strong>not</strong> certify physical braking or hardware compliance.
            </p>
          </div>
        </div>
      </div>

      {/* Safety Officer Veto + Crossing Simulator */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader
            title="Safety Officer Veto Authority"
            subtitle="Absolute veto overrides all task allocation and robot movement"
          />
          <div className="space-y-4 p-4 text-xs">
            <div className="flex items-center justify-between rounded-md border border-[#232936] bg-[#0B0D10] p-3">
              <div>
                <div className="font-semibold text-slate-100">Global Safety Veto</div>
                <div className="text-slate-400">
                  {safetyStatus?.safety_veto_active
                    ? 'ACTIVE — All robot movement and task allocation halted.'
                    : 'INACTIVE — Normal safety-monitored operation.'}
                </div>
              </div>
              <Badge
                className={
                  safetyStatus?.safety_veto_active
                    ? 'border-red-600 bg-red-950 text-red-300'
                    : 'border-emerald-700 bg-emerald-950 text-emerald-300'
                }
              >
                {safetyStatus?.safety_veto_active ? 'VETO ACTIVE' : 'NOMINAL'}
              </Badge>
            </div>

            <div className="flex gap-2">
              {safetyStatus?.safety_veto_active ? (
                <Button
                  variant="primary"
                  className="flex-1"
                  disabled={busy}
                  onClick={() =>
                    runAction(async () => {
                      await api.setSafetyVeto(false, 'Safety Officer cleared global veto')
                      onNotify('success', 'Safety Officer veto lifted.')
                    })
                  }
                >
                  <ShieldCheck className="h-4 w-4" /> Lift Safety Veto
                </Button>
              ) : (
                <Button
                  variant="danger"
                  className="flex-1"
                  disabled={busy}
                  onClick={() =>
                    runAction(async () => {
                      await api.setSafetyVeto(true, 'Safety Officer manual emergency halt')
                      onNotify('error', 'Safety Officer VETO activated — all active robots stopped.')
                    })
                  }
                >
                  <ShieldAlert className="h-4 w-4" /> Activate Safety Veto (Halt Fleet)
                </Button>
              )}
            </div>

            <div className="border-t border-[#232936] pt-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-semibold text-slate-200">Controlled Interlock Reset</span>
                <span className="font-mono text-[11px] text-slate-400">
                  Humans in zone: {safetyStatus?.humans_in_crossing_zone.length ?? 0}
                </span>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() =>
                    runAction(async () => {
                      await api.clearCrossing()
                      onNotify('info', 'Crossing zones cleared; stopped robots moved to RESET_PENDING.')
                    })
                  }
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Clear Crossing Zone
                </Button>
                <Button
                  variant="warning"
                  disabled={busy}
                  onClick={() => setConfirmResetOpen(true)}
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Controlled Safety Reset
                </Button>
              </div>
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader
            title="Human-Crossing Safety Simulator"
            subtitle="Test normal crossings, multiple humans, delayed detection, and communication failures"
          />
          <div className="space-y-3 p-4 text-xs">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-[11px] text-slate-400">Target Robot</label>
                <select
                  value={targetRobot}
                  onChange={(e) => setTargetRobot(e.target.value)}
                  className="mt-1 w-full rounded border border-[#2E3647] bg-[#171B23] px-2.5 py-1.5 font-mono text-xs text-slate-100"
                >
                  <option value="ALL">All Active Robots</option>
                  {safetyStatus?.robot_interlocks.map((r) => (
                    <option key={r.robot_id} value={r.robot_id}>
                      {r.robot_id} ({r.operational_state})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400">Walkway Zone</label>
                <select
                  value={walkway}
                  onChange={(e) => setWalkway(e.target.value)}
                  className="mt-1 w-full rounded border border-[#2E3647] bg-[#171B23] px-2.5 py-1.5 font-mono text-xs text-slate-100"
                >
                  <option value="W-01">W-01 (Central West)</option>
                  <option value="W-02">W-02 (Central East)</option>
                  <option value="W-03">W-03 (West Perimeter)</option>
                  <option value="W-04">W-04 (East Perimeter)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400">Simulated Delay (ms)</label>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  step={25}
                  value={delayMs}
                  onChange={(e) => setDelayMs(Number(e.target.value))}
                  className="mt-1 w-full rounded border border-[#2E3647] bg-[#171B23] px-2.5 py-1.5 font-mono text-xs text-slate-100"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-1.5 text-slate-300">
                <input
                  type="checkbox"
                  checked={multiHuman}
                  onChange={(e) => setMultiHuman(e.target.checked)}
                  className="accent-orange-400"
                />
                Multiple Humans (HP-001, HP-002, HP-003)
              </label>
              <label className="flex items-center gap-1.5 text-slate-300">
                <input
                  type="checkbox"
                  checked={commFail}
                  onChange={(e) => setCommFail(e.target.checked)}
                  className="accent-red-500"
                />
                Simulate Communication Failure (Fail-Safe Fault)
              </label>
            </div>

            <Button
              variant="danger"
              disabled={busy}
              onClick={() =>
                runAction(async () => {
                  const res = await api.triggerHumanCrossing({
                    robot_id: targetRobot === 'ALL' ? null : targetRobot,
                    picker_ids: multiHuman ? ['HP-001', 'HP-002', 'HP-003'] : ['HP-001'],
                    walkway_id: walkway,
                    distance_mm: 400,
                    simulated_delay_ms: delayMs,
                    simulate_comm_failure: commFail,
                  })
                  const first = res.events[0]
                  onNotify(
                    'error',
                    `Crossing event logged (${res.events.length} robot(s)). detection_to_stop_command_latency=${first?.measured_latency_ms} ms.`
                  )
                })
              }
            >
              <ShieldAlert className="h-4 w-4" /> Trigger Human-Crossing Safety Event
            </Button>

            {/* Interlock Live Status Grid */}
            <div className="grid grid-cols-1 gap-2 pt-2 sm:grid-cols-3">
              {safetyStatus?.robot_interlocks.map((ri) => (
                <div
                  key={ri.robot_id}
                  className="rounded border border-[#232936] bg-[#0B0D10] p-2.5 font-mono text-[11px]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-100">{ri.robot_id}</span>
                    <Badge
                      className={
                        ri.safety_interlock === 'CLEAR'
                          ? 'border-emerald-700 bg-emerald-950 text-emerald-300'
                          : 'border-red-700 bg-red-950 text-red-300'
                      }
                    >
                      {ri.safety_interlock}
                    </Badge>
                  </div>
                  <div className="mt-1 text-slate-400">
                    Op: {ri.operational_state} · {ri.speed_mps.toFixed(1)} m/s
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Safety Event Audit Table */}
      <Card>
        <CardHeader
          title={`Safety Event & Stop-Command Latency Log (${events.length})`}
          subtitle="Measured detection_to_stop_command_latency compared against idealized 266.67 ms budget"
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#232936] bg-[#171B23] text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-2.5">Time</th>
                <th className="px-4 py-2.5">Robot</th>
                <th className="px-4 py-2.5">Event Type</th>
                <th className="px-4 py-2.5">Interlock</th>
                <th className="px-4 py-2.5">Latency (ms)</th>
                <th className="px-4 py-2.5">≤ 267ms</th>
                <th className="px-4 py-2.5">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2430]">
              {events.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-400">
                    No safety events recorded yet.
                  </td>
                </tr>
              ) : (
                events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-[#171B23]/60">
                    <td className="px-4 py-2 font-mono text-slate-400">
                      {formatTimestamp(ev.detection_timestamp)}
                    </td>
                    <td className="px-4 py-2 font-mono font-semibold text-slate-100">
                      {ev.robot_id || 'FLEET'}
                    </td>
                    <td className="px-4 py-2 font-mono text-orange-300">{ev.event_type}</td>
                    <td className="px-4 py-2 font-mono text-slate-200">{ev.interlock_state}</td>
                    <td className="px-4 py-2 font-mono text-lime-400">
                      {ev.measured_latency_ms !== null ? `${ev.measured_latency_ms.toFixed(3)} ms` : '—'}
                    </td>
                    <td className="px-4 py-2">
                      {ev.within_idealized_budget === null ? (
                        '—'
                      ) : ev.within_idealized_budget ? (
                        <Badge className="border-emerald-700 bg-emerald-950 text-emerald-300">WITHIN</Badge>
                      ) : (
                        <Badge className="border-red-700 bg-red-950 text-red-300">EXCEEDED</Badge>
                      )}
                    </td>
                    <td className="px-4 py-2 text-slate-300">{ev.description}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Confirm Controlled Safety Interlock Reset"
        description="Confirm that all human walkways are physically clear. Note: resetting the safety interlock will NEVER clear an unresolved hardware Fault."
        confirmLabel="Confirm Safety Reset"
        variant="warning"
        loading={busy}
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          setConfirmResetOpen(false)
          runAction(async () => {
            const res = await api.resetSafety({
              confirmed: true,
              clear_walkway_first: false,
              operator_note: 'Operator confirmed crossing clear via Safety Centre',
            })
            onNotify('success', res.message)
          })
        }}
      />
    </div>
  )
}
