import React, { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, RefreshCw, Wrench } from 'lucide-react'
import { api } from '@/api/client'
import { Badge, Button, Card, CardHeader } from '@/components/ui/primitives'
import { formatTimestamp } from '@/lib/utils'
import type { AisleSegment, FaultIncident, Robot } from '@/types/binbot'

interface Props {
  onRefreshGlobal: () => Promise<void>
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void
}

const FAULT_TYPES = [
  'ROBOT_OFFLINE',
  'COMM_TIMEOUT',
  'BATTERY_CRITICAL',
  'MOTOR_FAILURE',
  'INVALID_SENSOR_DATA',
  'TASK_INTERRUPTION',
]

export const FaultManagementPage: React.FC<Props> = ({ onRefreshGlobal, onNotify }) => {
  const [faults, setFaults] = useState<FaultIncident[]>([])
  const [activeRobots, setActiveRobots] = useState<Robot[]>([])
  const [unreconciledSegments, setUnreconciledSegments] = useState<AisleSegment[]>([])
  const [robotId, setRobotId] = useState('RB-003')
  const [faultType, setFaultType] = useState('ROBOT_OFFLINE')
  const [desc, setDesc] = useState('')
  const [busy, setBusy] = useState(false)

  const load = async () => {
    try {
      const [f, r, segs] = await Promise.all([
        api.getFaults(),
        api.getRobots({ active_only: true }),
        api.getSegments(),
      ])
      setFaults(f)
      setActiveRobots(r)
      setUnreconciledSegments(segs.filter((s) => s.status === 'RECONCILIATION_REQUIRED'))
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to load fault records')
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
      onNotify('error', err instanceof Error ? err.message : 'Fault operation failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Fault Injection Panel */}
      <Card>
        <CardHeader
          title="Fault Injection & Safe Recovery Console"
          subtitle="Inject realistic hardware/network failures to verify task interruption, reservation reconciliation, and safe recovery"
        />
        <form
          className="flex flex-wrap items-end gap-3 p-4"
          onSubmit={(e) => {
            e.preventDefault()
            runAction(async () => {
              await api.faultRobot(robotId, faultType, desc || `Injected ${faultType}`)
              setDesc('')
              onNotify('error', `Fault ${faultType} injected on ${robotId}.`)
            })
          }}
        >
          <div>
            <label className="block text-[11px] text-slate-400">Robot</label>
            <select
              value={robotId}
              onChange={(e) => setRobotId(e.target.value)}
              className="mt-1 rounded border border-[#2E3647] bg-[#171B23] px-3 py-1.5 font-mono text-xs text-slate-100"
            >
              {activeRobots.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.id} ({r.status})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-slate-400">Fault Type</label>
            <select
              value={faultType}
              onChange={(e) => setFaultType(e.target.value)}
              className="mt-1 rounded border border-[#2E3647] bg-[#171B23] px-3 py-1.5 font-mono text-xs text-slate-100"
            >
              {FAULT_TYPES.map((ft) => (
                <option key={ft} value={ft}>
                  {ft}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-[11px] text-slate-400">Diagnostic Note</label>
            <input
              type="text"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Optional incident note..."
              className="mt-1 w-full rounded border border-[#2E3647] bg-[#171B23] px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500"
            />
          </div>
          <Button type="submit" variant="danger" disabled={busy}>
            <AlertTriangle className="h-3.5 w-3.5" /> Inject Fault
          </Button>
        </form>
      </Card>

      {/* Segments Requiring Reconciliation */}
      {unreconciledSegments.length > 0 && (
        <Card className="border-red-700/60">
          <CardHeader
            title={`Aisle Segments Pending Safety Reconciliation (${unreconciledSegments.length})`}
            subtitle="Uncertain occupancy segments are held unavailable until physical clearance is confirmed"
          />
          <div className="flex flex-wrap gap-2 p-4">
            {unreconciledSegments.map((seg) => (
              <div
                key={seg.id}
                className="flex items-center gap-3 rounded-md border border-red-800/60 bg-red-950/30 px-3 py-2 text-xs"
              >
                <span className="font-mono font-bold text-red-300">{seg.id}</span>
                <span className="text-slate-300">
                  Owner: {seg.occupied_by || seg.reserved_by || 'Unknown'}
                </span>
                <Button
                  size="sm"
                  variant="warning"
                  disabled={busy}
                  onClick={() =>
                    runAction(async () => {
                      await api.reconcileSegment(seg.id, 'Cleared via Fault Management console')
                      onNotify('success', `Segment ${seg.id} reconciled and marked AVAILABLE.`)
                    })
                  }
                >
                  <CheckCircle2 className="h-3 w-3" /> Confirm Clear
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Fault History & Recovery Action Log */}
      <Card>
        <CardHeader
          title={`Fault Incident History & Recovery Log (${faults.length})`}
          subtitle="Persisted fault incidents, interrupted tasks, affected segments, and recovery audit trails"
          action={
            <Button size="sm" variant="secondary" onClick={load}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </Button>
          }
        />
        <div className="divide-y divide-[#1E2430]">
          {faults.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">
              No fault incidents recorded. Use the panel above or Scenario 4 to test fault recovery.
            </div>
          ) : (
            faults.map((f) => {
              let logs: string[] = []
              let segs: string[] = []
              try {
                logs = JSON.parse(f.recovery_log_json || '[]')
                segs = JSON.parse(f.affected_segments_json || '[]')
              } catch {
                // ignore parse fallback
              }
              return (
                <div key={f.id} className="space-y-2 p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-slate-100">INC-{f.id}</span>
                      <Badge className="border-red-700 bg-red-950 text-red-300">{f.fault_type}</Badge>
                      <Badge
                        className={
                          f.status === 'RESOLVED'
                            ? 'border-emerald-700 bg-emerald-950 text-emerald-300'
                            : 'border-orange-700 bg-orange-950 text-orange-300'
                        }
                      >
                        {f.status}
                      </Badge>
                      <span className="font-mono text-sky-400">Robot: {f.robot_id}</span>
                      {f.task_id && <span className="font-mono text-orange-300">Task: {f.task_id}</span>}
                      {segs.length > 0 && (
                        <span className="font-mono text-slate-400">Segments: {segs.join(', ')}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-slate-500">
                        {formatTimestamp(f.created_at)}
                      </span>
                      {f.status !== 'RESOLVED' && (
                        <Button
                          size="sm"
                          variant="primary"
                          disabled={busy}
                          onClick={() =>
                            runAction(async () => {
                              const res = await api.recoverRobot(f.robot_id)
                              onNotify('success', res.message)
                            })
                          }
                        >
                          <Wrench className="h-3 w-3" /> Recover {f.robot_id}
                        </Button>
                      )}
                    </div>
                  </div>
                  <div className="rounded border border-[#1E2430] bg-[#0B0D10] p-2.5 font-mono text-[11px] text-slate-300 space-y-1">
                    {logs.map((line, i) => (
                      <div key={i}>{line}</div>
                    ))}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </Card>
    </div>
  )
}
