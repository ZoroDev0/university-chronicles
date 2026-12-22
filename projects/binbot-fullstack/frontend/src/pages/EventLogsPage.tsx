import React, { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { api } from '@/api/client'
import { Badge, Button, Card, CardHeader } from '@/components/ui/primitives'
import { formatTimestamp } from '@/lib/utils'
import type { ReservationAudit, RobotEvent, SafetyEvent } from '@/types/binbot'

export const EventLogsPage: React.FC<{
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void
}> = ({ onNotify }) => {
  const [tab, setTab] = useState<'robot' | 'reservations' | 'safety'>('robot')
  const [robotEvents, setRobotEvents] = useState<RobotEvent[]>([])
  const [resAudits, setResAudits] = useState<ReservationAudit[]>([])
  const [safetyEvents, setSafetyEvents] = useState<SafetyEvent[]>([])
  const [robotFilter, setRobotFilter] = useState('')

  const load = async () => {
    try {
      const [re, ra, se] = await Promise.all([
        api.getEvents({ robot_id: robotFilter || undefined, limit: 150 }),
        api.getReservationAudits(150),
        api.getSafetyEvents(150),
      ])
      setRobotEvents(re)
      setResAudits(ra)
      setSafetyEvents(se)
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to load logs')
    }
  }

  useEffect(() => {
    load()
  }, [robotFilter])

  return (
    <Card>
      <CardHeader
        title="Persisted Audit & Event Logs"
        subtitle="Immutable database audit trail for state transitions, rejected transitions, aisle locks, and safety stops"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              placeholder="Filter Robot ID (e.g. RB-001)"
              value={robotFilter}
              onChange={(e) => setRobotFilter(e.target.value)}
              className="rounded border border-[#2E3647] bg-[#171B23] px-2.5 py-1 font-mono text-xs text-slate-100 placeholder:text-slate-500"
            />
            <Button size="sm" variant="secondary" onClick={load}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </Button>
          </div>
        }
      />

      {/* Tabs */}
      <div className="flex gap-1 border-b border-[#232936] bg-[#0F1218] px-4 pt-2">
        {[
          { id: 'robot', label: `Robot Transitions (${robotEvents.length})` },
          { id: 'reservations', label: `Aisle Lock Audit (${resAudits.length})` },
          { id: 'safety', label: `Safety Events (${safetyEvents.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as 'robot' | 'reservations' | 'safety')}
            className={`rounded-t-md px-3 py-2 text-xs font-medium transition-colors ${
              tab === t.id
                ? 'border border-b-0 border-[#232936] bg-[#12151B] text-lime-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto">
        {tab === 'robot' && (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#232936] bg-[#171B23] text-[11px] uppercase text-slate-400">
              <tr>
                <th className="px-4 py-2">Time</th>
                <th className="px-4 py-2">Robot</th>
                <th className="px-4 py-2">Transition</th>
                <th className="px-4 py-2">Type</th>
                <th className="px-4 py-2">Result</th>
                <th className="px-4 py-2">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2430]">
              {robotEvents.map((ev) => (
                <tr key={ev.id}>
                  <td className="px-4 py-2 font-mono text-slate-400">{formatTimestamp(ev.timestamp)}</td>
                  <td className="px-4 py-2 font-mono font-semibold text-slate-100">{ev.robot_id}</td>
                  <td className="px-4 py-2 font-mono text-lime-400">
                    {ev.previous_state} → {ev.new_state}
                  </td>
                  <td className="px-4 py-2 font-mono text-slate-300">{ev.event_type}</td>
                  <td className="px-4 py-2">
                    <Badge
                      className={
                        ev.accepted
                          ? 'border-emerald-700 bg-emerald-950 text-emerald-300'
                          : 'border-red-700 bg-red-950 text-red-300'
                      }
                    >
                      {ev.accepted ? 'ACCEPTED' : 'REJECTED'}
                    </Badge>
                  </td>
                  <td className="px-4 py-2 text-slate-300">{ev.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === 'reservations' && (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#232936] bg-[#171B23] text-[11px] uppercase text-slate-400">
              <tr>
                <th className="px-4 py-2">Time</th>
                <th className="px-4 py-2">Segment</th>
                <th className="px-4 py-2">Robot</th>
                <th className="px-4 py-2">Action</th>
                <th className="px-4 py-2">Outcome</th>
                <th className="px-4 py-2">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2430]">
              {resAudits.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-2 font-mono text-slate-400">{formatTimestamp(a.timestamp)}</td>
                  <td className="px-4 py-2 font-mono font-semibold text-sky-400">{a.segment_id}</td>
                  <td className="px-4 py-2 font-mono text-slate-200">{a.robot_id || '—'}</td>
                  <td className="px-4 py-2 font-mono text-slate-300">{a.action}</td>
                  <td className="px-4 py-2">
                    <Badge
                      className={
                        a.outcome === 'GRANTED' || a.outcome === 'RELEASED' || a.outcome === 'CLEARED'
                          ? 'border-emerald-700 bg-emerald-950 text-emerald-300'
                          : 'border-orange-700 bg-orange-950 text-orange-300'
                      }
                    >
                      {a.outcome}
                    </Badge>
                  </td>
                  <td className="px-4 py-2 text-slate-300">{a.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === 'safety' && (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#232936] bg-[#171B23] text-[11px] uppercase text-slate-400">
              <tr>
                <th className="px-4 py-2">Time</th>
                <th className="px-4 py-2">Robot</th>
                <th className="px-4 py-2">Event</th>
                <th className="px-4 py-2">Latency</th>
                <th className="px-4 py-2">Interlock</th>
                <th className="px-4 py-2">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2430]">
              {safetyEvents.map((se) => (
                <tr key={se.id}>
                  <td className="px-4 py-2 font-mono text-slate-400">{formatTimestamp(se.detection_timestamp)}</td>
                  <td className="px-4 py-2 font-mono font-semibold text-slate-100">{se.robot_id || 'FLEET'}</td>
                  <td className="px-4 py-2 font-mono text-orange-300">{se.event_type}</td>
                  <td className="px-4 py-2 font-mono text-lime-400">
                    {se.measured_latency_ms !== null ? `${se.measured_latency_ms.toFixed(3)} ms` : '—'}
                  </td>
                  <td className="px-4 py-2 font-mono text-slate-200">{se.interlock_state}</td>
                  <td className="px-4 py-2 text-slate-300">{se.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </Card>
  )
}
