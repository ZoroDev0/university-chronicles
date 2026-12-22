import React from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card, CardHeader, StatCard } from '@/components/ui/primitives'
import type { OverviewData } from '@/types/binbot'

export const AnalyticsPage: React.FC<{ overview: OverviewData | null }> = ({ overview }) => {
  if (!overview) {
    return <div className="p-6 text-sm text-slate-400">Loading analytics from backend...</div>
  }

  const { fleet, tasks, throughput, warehouse, safety_and_faults, charts, metric_definitions } = overview

  const comparisonData = [
    {
      name: 'Throughput (Picks/Hr)',
      Actual: throughput.actual_picks_per_hour ?? 0,
      Target: throughput.target_picks_per_hour,
    },
  ]

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Actual Picks / Hour"
          value={
            throughput.actual_picks_per_hour !== null
              ? throughput.actual_picks_per_hour.toFixed(2)
              : 'Not yet measured'
          }
          subtext={`Elapsed active sim time: ${throughput.measured_sim_time_seconds}s (paused excluded)`}
          accent="lime"
        />
        <StatCard
          label="Case-Study Target"
          value={`${throughput.target_picks_per_hour} / hr`}
          subtext="Objective only — never overrides safety"
          accent="blue"
        />
        <StatCard
          label="Avg Task Duration"
          value={
            tasks.average_task_duration_seconds !== null
              ? `${tasks.average_task_duration_seconds}s`
              : 'No completions'
          }
          subtext={`${tasks.completed_picks} completed · ${tasks.interrupted_tasks} interrupted`}
        />
        <StatCard
          label="Robot / Aisle Utilization"
          value={`${fleet.robot_utilization_pct}% / ${warehouse.aisle_utilization_pct}%`}
          subtext={`Faults: ${safety_and_faults.robot_fault_count} · Safety events: ${safety_and_faults.safety_event_count}`}
          accent="orange"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Actual vs Target Picking Rate"
            subtitle="Target (900 picks/hr) is shown separately from measured simulation throughput"
          />
          <div className="h-64 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E2430" />
                <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#12151B', borderColor: '#232936', fontSize: 12 }} />
                <Legend />
                <Bar dataKey="Actual" fill="#A3E635" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Target" fill="#38BDF8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Full 120-Robot Fleet vs Active Sim State Breakdown"
            subtitle="Real counts aggregated from persisted robot records"
          />
          <div className="h-64 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.robot_state_distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E2430" />
                <XAxis dataKey="state" tick={{ fill: '#94A3B8', fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#12151B', borderColor: '#232936', fontSize: 12 }} />
                <Legend />
                <Bar dataKey="active_count" name="Active Sim" fill="#A3E635" radius={[4, 4, 0, 0]} />
                <Bar dataKey="fleet_count" name="All 120 Fleet" fill="#64748B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Formula & Integrity Documentation */}
      <Card>
        <CardHeader
          title="Metric Formulas & Data Integrity Definitions"
          subtitle="Every KPI is derived strictly from persisted SQLite records with paused time excluded"
        />
        <div className="divide-y divide-[#1E2430] text-xs">
          {Object.entries(metric_definitions).map(([key, formula]) => (
            <div key={key} className="grid grid-cols-1 gap-1 px-4 py-2.5 md:grid-cols-3">
              <div className="font-mono font-semibold text-lime-400">{key}</div>
              <div className="text-slate-300 md:col-span-2">{formula}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
