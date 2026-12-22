import React, { useEffect, useState } from 'react'
import { AlertTriangle, History, Power, Wrench } from 'lucide-react'
import { api } from '@/api/client'
import { Badge, Button, Card, CardHeader } from '@/components/ui/primitives'
import { formatTimestamp, getRobotVisualColor } from '@/lib/utils'
import type { Robot, RobotEvent } from '@/types/binbot'

interface Props {
  onRefreshGlobal: () => Promise<void>
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void
}

export const RobotFleetPage: React.FC<Props> = ({ onRefreshGlobal, onNotify }) => {
  const [robots, setRobots] = useState<Robot[]>([])
  const [activeOnly, setActiveOnly] = useState<boolean>(false)
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [search, setSearch] = useState<string>('')
  const [historyRobotId, setHistoryRobotId] = useState<string | null>(null)
  const [historyEvents, setHistoryEvents] = useState<RobotEvent[]>([])
  const [loading, setLoading] = useState<boolean>(false)

  const loadRobots = async () => {
    setLoading(true)
    try {
      const data = await api.getRobots({
        active_only: activeOnly,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
      })
      setRobots(data)
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to load fleet')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRobots()
  }, [activeOnly, statusFilter])

  const openHistory = async (robotId: string) => {
    setHistoryRobotId(robotId)
    try {
      const evs = await api.getRobotEvents(robotId, 50)
      setHistoryEvents(evs)
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to load history')
    }
  }

  const filtered = robots.filter(
    (r) =>
      r.id.toLowerCase().includes(search.toLowerCase()) ||
      r.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title="Robot Fleet Management (120 Units)"
          subtitle="Canonical state machine: Idle → Assigned → Moving → Lifting → Transporting → Delivering → Idle | Fault ↔ Recovery"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="Search RB-001..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="rounded border border-[#2E3647] bg-[#171B23] px-2.5 py-1 text-xs text-slate-100 placeholder:text-slate-500"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded border border-[#2E3647] bg-[#171B23] px-2.5 py-1 text-xs text-slate-200"
              >
                <option value="ALL">All States</option>
                {['Idle', 'Assigned', 'Moving', 'Lifting', 'Transporting', 'Delivering', 'Fault', 'Recovery'].map(
                  (st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  )
                )}
              </select>
              <label className="flex items-center gap-1.5 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={activeOnly}
                  onChange={(e) => setActiveOnly(e.target.checked)}
                  className="accent-lime-400"
                />
                Active in Sim Only
              </label>
            </div>
          }
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#232936] bg-[#171B23] text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-2.5">Robot ID</th>
                <th className="px-4 py-2.5">Sim Mode</th>
                <th className="px-4 py-2.5">Op State</th>
                <th className="px-4 py-2.5">Safety Interlock</th>
                <th className="px-4 py-2.5">Position</th>
                <th className="px-4 py-2.5">Task</th>
                <th className="px-4 py-2.5">Battery</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2430]">
              {loading && robots.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-slate-400">
                    Loading fleet...
                  </td>
                </tr>
              ) : (
                filtered.slice(0, 60).map((r) => {
                  const visual = getRobotVisualColor(r)
                  return (
                    <tr key={r.id} className="hover:bg-[#171B23]/60">
                      <td className="px-4 py-2.5 font-mono font-semibold text-slate-100">{r.id}</td>
                      <td className="px-4 py-2.5">
                        <Badge
                          className={
                            r.is_active_in_sim
                              ? 'border-lime-600 bg-lime-950/60 text-lime-300'
                              : 'border-slate-700 bg-slate-900 text-slate-400'
                          }
                        >
                          {r.is_active_in_sim ? 'ACTIVE' : 'STAGED'}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge className={visual.badgeClass}>{r.status}</Badge>
                      </td>
                      <td className="px-4 py-2.5 font-mono">
                        <span
                          className={
                            r.safety_interlock === 'CLEAR' ? 'text-emerald-400' : 'text-red-400 font-bold'
                          }
                        >
                          {r.safety_interlock}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-300">{r.current_node}</td>
                      <td className="px-4 py-2.5 font-mono text-sky-400">{r.current_task_id || '—'}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-300">{r.battery.toFixed(0)}%</td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="ghost"
                            title="View state transition history"
                            onClick={() => openHistory(r.id)}
                          >
                            <History className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={async () => {
                              try {
                                await api.toggleRobotActive(r.id, !r.is_active_in_sim)
                                await loadRobots()
                                await onRefreshGlobal()
                                onNotify(
                                  'info',
                                  `${r.id} ${!r.is_active_in_sim ? 'activated' : 'deactivated'} in simulation.`
                                )
                              } catch (err) {
                                onNotify('error', err instanceof Error ? err.message : 'Update failed')
                              }
                            }}
                          >
                            <Power className="h-3 w-3" /> {r.is_active_in_sim ? 'Stage' : 'Activate'}
                          </Button>
                          {r.status !== 'Fault' ? (
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={async () => {
                                try {
                                  await api.faultRobot(r.id, 'MOTOR_FAILURE', 'Fault injected from Fleet table')
                                  await loadRobots()
                                  await onRefreshGlobal()
                                  onNotify('error', `Fault injected on ${r.id}.`)
                                } catch (err) {
                                  onNotify('error', err instanceof Error ? err.message : 'Fault failed')
                                }
                              }}
                            >
                              <AlertTriangle className="h-3 w-3" /> Fault
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={async () => {
                                try {
                                  const res = await api.recoverRobot(r.id)
                                  await loadRobots()
                                  await onRefreshGlobal()
                                  onNotify('success', res.message)
                                } catch (err) {
                                  onNotify('error', err instanceof Error ? err.message : 'Recovery failed')
                                }
                              }}
                            >
                              <Wrench className="h-3 w-3" /> Recover
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
          {filtered.length > 60 && (
            <div className="border-t border-[#232936] px-4 py-2 text-xs text-slate-400">
              Showing first 60 of {filtered.length} matching robots. Use search or filters to narrow down.
            </div>
          )}
        </div>
      </Card>

      {historyRobotId && (
        <Card>
          <CardHeader
            title={`Transition & Audit History — ${historyRobotId}`}
            subtitle="Includes both accepted and rejected state-transition attempts"
            action={
              <Button size="sm" variant="secondary" onClick={() => setHistoryRobotId(null)}>
                Close
              </Button>
            }
          />
          <div className="max-h-72 overflow-y-auto divide-y divide-[#1E2430]">
            {historyEvents.length === 0 ? (
              <div className="p-4 text-xs text-slate-400">No recorded events for {historyRobotId}.</div>
            ) : (
              historyEvents.map((ev) => (
                <div key={ev.id} className="flex items-center justify-between gap-3 px-4 py-2 text-xs">
                  <div className="flex items-center gap-2">
                    <Badge
                      className={
                        ev.accepted
                          ? 'border-emerald-700 bg-emerald-950/60 text-emerald-300'
                          : 'border-red-700 bg-red-950 text-red-300'
                      }
                    >
                      {ev.accepted ? 'ACCEPTED' : 'REJECTED'}
                    </Badge>
                    <span className="font-mono text-lime-400">
                      {ev.previous_state} → {ev.new_state}
                    </span>
                    <span className="text-slate-300">{ev.description}</span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500">{formatTimestamp(ev.timestamp)}</span>
                </div>
              ))
            )}
          </div>
        </Card>
      )}
    </div>
  )
}
