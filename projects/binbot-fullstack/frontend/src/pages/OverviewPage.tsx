import React from 'react'
import {
  Activity,
  AlertOctagon,
  Bot,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Users,
  Warehouse,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Badge, Card, CardHeader, StatCard } from '@/components/ui/primitives'
import { formatTimestamp } from '@/lib/utils'
import type { OverviewData } from '@/types/binbot'

export const OverviewPage: React.FC<{ overview: OverviewData | null }> = ({ overview }) => {
  if (!overview) {
    return (
      <div className="p-6 text-sm text-slate-400">
        Loading live operational telemetry from backend...
      </div>
    )
  }

  const { fleet, tasks, throughput, warehouse, safety_and_faults, charts, recent_activity } = overview

  return (
    <div className="space-y-5">
      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-6">
        <StatCard
          label="Total Robot Fleet"
          value={fleet.total_robots}
          subtext={`${fleet.active_simulation_robots} active in simulation`}
          accent="lime"
          icon={<Bot className="h-4 w-4" />}
        />
        <StatCard
          label="Human Pickers"
          value={fleet.human_pickers}
          subtext="Case-study workforce"
          icon={<Users className="h-4 w-4" />}
        />
        <StatCard
          label="Completed Picks"
          value={tasks.completed_picks}
          subtext={`${tasks.pending_picks} pending · ${tasks.active_tasks} active`}
          accent="lime"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <StatCard
          label="Picks / Hour (Actual)"
          value={
            throughput.actual_picks_per_hour !== null
              ? throughput.actual_picks_per_hour.toFixed(1)
              : 'Not measured'
          }
          subtext={`Target: ${throughput.target_picks_per_hour} picks/hr`}
          accent="blue"
          icon={<Activity className="h-4 w-4" />}
        />
        <StatCard
          label="Faulted / E-Stop"
          value={`${fleet.faulted_robots} / ${fleet.emergency_stops}`}
          subtext={`${safety_and_faults.safety_event_count} safety events`}
          accent={fleet.faulted_robots > 0 || fleet.emergency_stops > 0 ? 'red' : 'default'}
          icon={<ShieldAlert className="h-4 w-4" />}
        />
        <StatCard
          label="Aisle Utilization"
          value={`${warehouse.aisle_utilization_pct}%`}
          subtext={`${warehouse.busy_segments} / ${warehouse.total_segments} segments`}
          accent="orange"
          icon={<Warehouse className="h-4 w-4" />}
        />
      </div>

      {/* Secondary Fleet Breakdown */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card className="px-4 py-3">
          <div className="text-[11px] uppercase tracking-wider text-slate-400">Idle Robots (Active)</div>
          <div className="mt-1 font-mono text-xl font-bold text-emerald-400">{fleet.idle_robots}</div>
        </Card>
        <Card className="px-4 py-3">
          <div className="text-[11px] uppercase tracking-wider text-slate-400">Moving Robots</div>
          <div className="mt-1 font-mono text-xl font-bold text-sky-400">{fleet.moving_robots}</div>
        </Card>
        <Card className="px-4 py-3">
          <div className="text-[11px] uppercase tracking-wider text-slate-400">Robot Availability</div>
          <div className="mt-1 font-mono text-xl font-bold text-slate-100">{fleet.robot_availability_pct}%</div>
        </Card>
        <Card className="px-4 py-3">
          <div className="text-[11px] uppercase tracking-wider text-slate-400">Avg Stop Cmd Latency</div>
          <div className="mt-1 font-mono text-xl font-bold text-orange-300">
            {safety_and_faults.avg_detection_to_stop_command_latency_ms !== null
              ? `${safety_and_faults.avg_detection_to_stop_command_latency_ms} ms`
              : 'No events'}
          </div>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader
            title="Active Robot State Distribution"
            subtitle="Live counts from backend state machine"
          />
          <div className="h-60 p-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.robot_state_distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E2430" />
                <XAxis dataKey="state" tick={{ fill: '#94A3B8', fontSize: 10 }} interval={0} angle={-25} textAnchor="end" height={45} />
                <YAxis allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#12151B', borderColor: '#232936', fontSize: 12 }}
                />
                <Bar dataKey="active_count" name="Active Sim Robots" fill="#A3E635" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Picking Performance (Completed)"
            subtitle={`Measured completions vs ${throughput.target_picks_per_hour}/hr target`}
          />
          <div className="h-60 p-3">
            {charts.hourly_picking_performance.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center text-xs text-slate-400">
                <Clock className="mb-2 h-6 w-6 text-slate-600" />
                No completed picks recorded yet. Start or step the simulation to measure real throughput.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.hourly_picking_performance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E2430" />
                  <XAxis dataKey="bucket" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#12151B', borderColor: '#232936', fontSize: 12 }}
                  />
                  <Bar dataKey="completed_picks" name="Completed Picks" fill="#38BDF8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Safety Incident Breakdown"
            subtitle="Persisted safety interlock & crossing events"
          />
          <div className="h-60 p-3">
            {charts.safety_incidents.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center text-xs text-slate-400">
                <AlertOctagon className="mb-2 h-6 w-6 text-slate-600" />
                No safety incidents recorded. Trigger a human crossing in Live Warehouse or Safety Centre.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.safety_incidents}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E2430" />
                  <XAxis dataKey="event_type" tick={{ fill: '#94A3B8', fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#12151B', borderColor: '#232936', fontSize: 12 }}
                  />
                  <Bar dataKey="count" name="Events" fill="#F97316" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      {/* Recent Activity Feed */}
      <Card>
        <CardHeader
          title="Recent Operational Activity"
          subtitle="Persisted robot state transitions, interlock changes, and fault events"
        />
        <div className="divide-y divide-[#1E2430]">
          {recent_activity.length === 0 ? (
            <div className="p-4 text-xs text-slate-400">No events recorded yet.</div>
          ) : (
            recent_activity.slice(0, 10).map((ev) => (
              <div key={ev.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
                <div className="flex items-center gap-2.5">
                  <Badge
                    className={
                      ev.accepted
                        ? 'border-slate-700 bg-slate-800/80 text-slate-200'
                        : 'border-red-700 bg-red-950 text-red-300'
                    }
                  >
                    {ev.robot_id}
                  </Badge>
                  <span className="font-mono text-[11px] text-lime-400">
                    {ev.previous_state} → {ev.new_state}
                  </span>
                  <span className="text-slate-300">{ev.description}</span>
                </div>
                <span className="font-mono text-[11px] text-slate-500">
                  {formatTimestamp(ev.timestamp)}
                </span>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  )
}
