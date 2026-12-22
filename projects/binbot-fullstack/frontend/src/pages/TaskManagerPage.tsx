import React, { useEffect, useState } from 'react'
import { CheckCircle, Play, Plus, RefreshCw, UserCheck, XCircle } from 'lucide-react'
import { api } from '@/api/client'
import { Badge, Button, Card, CardHeader } from '@/components/ui/primitives'
import { formatTimestamp } from '@/lib/utils'
import type { Task } from '@/types/binbot'

interface Props {
  onRefreshGlobal: () => Promise<void>
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void
}

const PICKUPS = ['P-01', 'P-02', 'P-03', 'P-04', 'P-05', 'P-06']
const DELIVERIES = ['D-01', 'D-02', 'D-03', 'D-04']

const STATUS_BADGES: Record<string, string> = {
  queued: 'border-slate-600 bg-slate-800 text-slate-200',
  assigned: 'border-sky-700 bg-sky-950 text-sky-300',
  in_progress: 'border-purple-700 bg-purple-950 text-purple-300',
  completed: 'border-emerald-700 bg-emerald-950 text-emerald-300',
  interrupted: 'border-orange-700 bg-orange-950 text-orange-300',
  cancelled: 'border-red-800 bg-red-950/70 text-red-300',
}

export const TaskManagerPage: React.FC<Props> = ({ onRefreshGlobal, onNotify }) => {
  const [tasks, setTasks] = useState<Task[]>([])
  const [pickup, setPickup] = useState('P-01')
  const [delivery, setDelivery] = useState('D-01')
  const [priority, setPriority] = useState(1)
  const [pickerId, setPickerId] = useState('HP-001')
  const [busy, setBusy] = useState(false)

  const loadTasks = async () => {
    try {
      const data = await api.getTasks()
      setTasks(data)
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to load tasks')
    }
  }

  useEffect(() => {
    loadTasks()
  }, [])

  const runAction = async (fn: () => Promise<void>) => {
    setBusy(true)
    try {
      await fn()
      await loadTasks()
      await onRefreshGlobal()
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Task operation failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Create Task Card */}
      <Card>
        <CardHeader
          title="Create Picking Task"
          subtitle="Tasks enter 'queued' status and are allocated deterministically to eligible idle, safety-clear robots"
        />
        <form
          className="flex flex-wrap items-end gap-3 p-4"
          onSubmit={(e) => {
            e.preventDefault()
            runAction(async () => {
              const t = await api.createTask(pickup, delivery, priority, pickerId || undefined)
              onNotify('success', `Created picking task ${t.id} (${t.pickup_location} → ${t.delivery_location}).`)
            })
          }}
        >
          <div>
            <label className="block text-[11px] text-slate-400">Pickup Station</label>
            <select
              value={pickup}
              onChange={(e) => setPickup(e.target.value)}
              className="mt-1 rounded border border-[#2E3647] bg-[#171B23] px-3 py-1.5 text-xs text-slate-100"
            >
              {PICKUPS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-slate-400">Delivery Station</label>
            <select
              value={delivery}
              onChange={(e) => setDelivery(e.target.value)}
              className="mt-1 rounded border border-[#2E3647] bg-[#171B23] px-3 py-1.5 text-xs text-slate-100"
            >
              {DELIVERIES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-slate-400">Priority (1=High)</label>
            <select
              value={priority}
              onChange={(e) => setPriority(Number(e.target.value))}
              className="mt-1 rounded border border-[#2E3647] bg-[#171B23] px-3 py-1.5 text-xs text-slate-100"
            >
              {[1, 2, 3, 4, 5].map((p) => (
                <option key={p} value={p}>
                  P{p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-slate-400">Picker ID</label>
            <input
              type="text"
              value={pickerId}
              onChange={(e) => setPickerId(e.target.value)}
              className="mt-1 w-28 rounded border border-[#2E3647] bg-[#171B23] px-2.5 py-1.5 font-mono text-xs text-slate-100"
            />
          </div>
          <Button type="submit" variant="primary" disabled={busy}>
            <Plus className="h-3.5 w-3.5" /> Create Task
          </Button>
        </form>
      </Card>

      {/* Tasks Table */}
      <Card>
        <CardHeader
          title={`Picking Task Queue & Lifecycle (${tasks.length})`}
          subtitle="Full lifecycle: queued → assigned → in_progress → completed | interrupted → reassigned | cancelled"
          action={
            <Button size="sm" variant="secondary" onClick={loadTasks}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </Button>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#232936] bg-[#171B23] text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-2.5">Task ID</th>
                <th className="px-4 py-2.5">Route</th>
                <th className="px-4 py-2.5">Pri</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Robot / Picker</th>
                <th className="px-4 py-2.5">Created / Completed</th>
                <th className="px-4 py-2.5 text-right">Lifecycle Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2430]">
              {tasks.map((t) => (
                <tr key={t.id} className="hover:bg-[#171B23]/60">
                  <td className="px-4 py-2.5 font-mono font-semibold text-slate-100">{t.id}</td>
                  <td className="px-4 py-2.5 font-mono text-slate-200">
                    {t.pickup_location} → {t.delivery_location}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-300">P{t.priority}</td>
                  <td className="px-4 py-2.5">
                    <Badge className={STATUS_BADGES[t.status] || ''}>{t.status}</Badge>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-300">
                    {t.robot_id || 'Unassigned'} · {t.picker_id || '—'}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-slate-400">
                    {formatTimestamp(t.created_at)} / {formatTimestamp(t.completed_at)}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <div className="inline-flex flex-wrap justify-end gap-1.5">
                      {t.status === 'queued' && (
                        <Button
                          size="sm"
                          variant="primary"
                          disabled={busy}
                          onClick={() =>
                            runAction(async () => {
                              const res = await api.assignTask(t.id)
                              if (res.allocation_decision.allocated) {
                                onNotify(
                                  'success',
                                  `Allocated ${t.id} to ${res.allocation_decision.selected_robot_id} (distance: ${res.allocation_decision.distance_to_pickup} segs).`
                                )
                              } else {
                                onNotify('info', String(res.allocation_decision.reason))
                              }
                            })
                          }
                        >
                          <UserCheck className="h-3 w-3" /> Assign
                        </Button>
                      )}
                      {t.status === 'assigned' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={busy}
                          onClick={() =>
                            runAction(async () => {
                              await api.startTask(t.id)
                              onNotify('info', `Started task ${t.id}.`)
                            })
                          }
                        >
                          <Play className="h-3 w-3" /> Start
                        </Button>
                      )}
                      {t.status === 'in_progress' && (
                        <Button
                          size="sm"
                          variant="primary"
                          disabled={busy}
                          onClick={() =>
                            runAction(async () => {
                              await api.completeTask(t.id)
                              onNotify('success', `Completed task ${t.id}.`)
                            })
                          }
                        >
                          <CheckCircle className="h-3 w-3" /> Complete
                        </Button>
                      )}
                      {t.status === 'interrupted' && (
                        <Button
                          size="sm"
                          variant="warning"
                          disabled={busy}
                          onClick={() =>
                            runAction(async () => {
                              const res = await api.reassignTask(t.id)
                              if (res.allocation_decision.allocated) {
                                onNotify(
                                  'success',
                                  `Reassigned interrupted task ${t.id} to ${res.allocation_decision.selected_robot_id}.`
                                )
                              } else {
                                onNotify('info', String(res.allocation_decision.reason))
                              }
                            })
                          }
                        >
                          <RefreshCw className="h-3 w-3" /> Reassign
                        </Button>
                      )}
                      {!['completed', 'cancelled'].includes(t.status) && (
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={busy}
                          onClick={() =>
                            runAction(async () => {
                              await api.cancelTask(t.id)
                              onNotify('info', `Cancelled task ${t.id}.`)
                            })
                          }
                        >
                          <XCircle className="h-3 w-3" /> Cancel
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
