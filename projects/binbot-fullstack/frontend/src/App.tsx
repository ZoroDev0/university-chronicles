import React, { useCallback, useEffect, useState } from 'react'
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Bot,
  Box,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  Map as MapIcon,
  Pause,
  Play,
  RotateCcw,
  ScrollText,
  Search,
  Settings,
  ShieldAlert,
  StepForward,
  Wifi,
  WifiOff,
} from 'lucide-react'
import { api } from '@/api/client'
import { ConfirmDialog, ToastBanner } from '@/components/ui/primitives'
import { Warehouse3DExperience } from '@/components/warehouse3d/Warehouse3DExperience'
import { useFleetSocket } from '@/hooks/useFleetSocket'
import { cn, formatSimTime, formatTimestamp } from '@/lib/utils'
import { AnalyticsPage } from '@/pages/AnalyticsPage'
import { EventLogsPage } from '@/pages/EventLogsPage'
import { FaultManagementPage } from '@/pages/FaultManagementPage'
import { LiveWarehousePage } from '@/pages/LiveWarehousePage'
import { OverviewPage } from '@/pages/OverviewPage'
import { RobotFleetPage } from '@/pages/RobotFleetPage'
import { SafetyCentrePage } from '@/pages/SafetyCentrePage'
import { SystemSettingsPage } from '@/pages/SystemSettingsPage'
import { TaskManagerPage } from '@/pages/TaskManagerPage'
import type { LiveSnapshot, OverviewData, SimulationStatus, Task, WarehouseMapData } from '@/types/binbot'

type NavTab =
  | '3d'
  | 'overview'
  | 'warehouse'
  | 'fleet'
  | 'tasks'
  | 'safety'
  | 'faults'
  | 'analytics'
  | 'events'
  | 'settings'

const NAV_ITEMS: { id: NavTab; label: string; subtitle: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: '3d', label: '3D Live Warehouse', subtitle: 'Interactive 3D Digital Twin', icon: Box },
  { id: 'overview', label: 'Overview', subtitle: 'KPIs & Charts', icon: LayoutDashboard },
  { id: 'warehouse', label: '2D SVG Map', subtitle: 'Schematic Floor Grid', icon: MapIcon },
  { id: 'fleet', label: 'Robot Fleet', subtitle: '120 Units & State Machine', icon: Bot },
  { id: 'tasks', label: 'Task Manager', subtitle: 'Allocation & Lifecycle', icon: ClipboardList },
  { id: 'safety', label: 'Safety Centre', subtitle: 'Interlocks & 267ms Budget', icon: ShieldAlert },
  { id: 'faults', label: 'Fault Management', subtitle: 'Injection & Recovery', icon: AlertTriangle },
  { id: 'analytics', label: 'Analytics', subtitle: 'Throughput vs 900/hr Target', icon: BarChart3 },
  { id: 'events', label: 'Event Logs', subtitle: 'Persisted Audit Trail', icon: ScrollText },
  { id: 'settings', label: 'System Settings', subtitle: 'Scale 1-120 & Scenarios', icon: Settings },
]

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('3d')
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [overview, setOverview] = useState<OverviewData | null>(null)
  const [mapData, setMapData] = useState<WarehouseMapData | null>(null)
  const [simulation, setSimulation] = useState<SimulationStatus | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [resetDialogOpen, setResetDialogOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null)

  const notify = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    setToast({ type, message })
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(null), 5000)
    return () => window.clearTimeout(t)
  }, [toast])

  const refreshAll = useCallback(async () => {
    try {
      const [ov, mp, sim, tsk] = await Promise.all([
        api.getOverview(),
        api.getWarehouseMap(),
        api.getSimulationStatus(),
        api.getTasks(),
      ])
      setOverview(ov)
      setMapData(mp)
      setSimulation(sim)
      setTasks(tsk)
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Backend connection error')
    }
  }, [notify])

  useEffect(() => {
    refreshAll()
  }, [refreshAll])

  // Auto-retry loading mapData if backend comes online after frontend
  useEffect(() => {
    if (mapData) return
    const retry = window.setInterval(() => {
      refreshAll()
    }, 3000)
    return () => window.clearInterval(retry)
  }, [mapData, refreshAll])

  const handleSnapshot = useCallback((snapshot: LiveSnapshot) => {
    if (snapshot.overview) setOverview(snapshot.overview)
    if (snapshot.simulation) setSimulation(snapshot.simulation)
    setMapData((prev) =>
      prev
        ? {
            ...prev,
            active_robots: snapshot.active_robots,
            segments: snapshot.segments,
            visible_pickers: snapshot.visible_pickers,
          }
        : prev
    )
    api.getTasks().then(setTasks).catch(() => {})
  }, [])

  const { status: wsStatus, lastUpdatedAt } = useFleetSocket(handleSnapshot)

  const alertCount =
    (overview?.fleet.faulted_robots ?? 0) +
    (overview?.fleet.emergency_stops ?? 0) +
    (overview?.safety_and_faults.safety_veto_active ? 1 : 0)

  const isRunning = Boolean(simulation?.is_running && !simulation.is_paused)
  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0]

  const handleSimAction = async (fn: () => Promise<unknown>, successMsg: string) => {
    setBusy(true)
    try {
      await fn()
      await refreshAll()
      notify('info', successMsg)
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Simulation command failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className={cn(
        'flex h-screen flex-col overflow-hidden',
        activeTab === '3d' ? 'bg-[#E9F1FC] text-slate-900' : 'bg-[#0B0D10] text-slate-100'
      )}
    >
      {/* WARE-TRACK STYLE TOP NAVIGATION BAR */}
      <header className="z-40 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200/90 bg-white/95 px-4 text-slate-800 shadow-sm backdrop-blur-md">
        {/* Brand Logo */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveTab('3d')}
            className="flex items-center gap-2 text-left"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#2563EB] text-white shadow-sm">
              <Box className="h-4.5 w-4.5" />
            </div>
            <span className="text-base font-extrabold tracking-tight text-slate-900">
              BinBot
            </span>
          </button>

          {/* Search Input */}
          <div className="relative hidden md:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search robots, tasks, segments, pickers..."
              className="w-64 rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none lg:w-72"
            />
          </div>
        </div>

        {/* Center Hub & Module Switcher Dropdown */}
        <div className="relative">
          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/90 px-3 py-1.5 text-left hover:border-blue-300 hover:bg-blue-50/40"
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-600 text-white">
              <currentNav.icon className="h-3.5 w-3.5" />
            </div>
            <div className="hidden sm:block">
              <div className="text-xs font-bold text-slate-900 leading-tight">
                {currentNav.label}
              </div>
              <div className="text-[10px] text-slate-500 leading-tight">
                WH-01 · {overview?.fleet.active_simulation_robots ?? 3}/{overview?.fleet.total_robots ?? 120} active
              </div>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {menuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
              <div className="absolute left-1/2 top-12 z-50 w-72 -translate-x-1/2 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl">
                <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  BinBot Views &amp; Control Modules
                </div>
                <div className="space-y-0.5">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon
                    const isActive = activeTab === item.id
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setActiveTab(item.id)
                          setMenuOpen(false)
                        }}
                        className={cn(
                          'flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors',
                          isActive
                            ? 'bg-blue-50 text-blue-700'
                            : 'text-slate-700 hover:bg-slate-50'
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <div>
                          <div className="text-xs font-semibold leading-tight">{item.label}</div>
                          <div className="text-[10px] text-slate-400">{item.subtitle}</div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Right Controls: Live Status, Sim Play/Pause/Step/Reset, Alerts */}
        <div className="flex items-center gap-2">
          {/* Live WS + Sim Clock Pill */}
          <div
            className={cn(
              'hidden items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] font-semibold sm:flex',
              wsStatus === 'connected'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-red-200 bg-red-50 text-red-700'
            )}
            title={lastUpdatedAt ? `Last sync: ${formatTimestamp(lastUpdatedAt)}` : 'Live telemetry'}
          >
            {wsStatus === 'connected' ? (
              <Wifi className="h-3 w-3" />
            ) : (
              <WifiOff className="h-3 w-3" />
            )}
            <span>{wsStatus === 'connected' ? 'Live' : 'Stale'}</span>
            <span className="text-slate-400">|</span>
            <span>{formatSimTime(simulation?.sim_time_seconds ?? 0)}</span>
          </div>

          {/* Play / Pause / Step / Reset */}
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
            {isRunning ? (
              <button
                disabled={busy}
                onClick={() => handleSimAction(() => api.pauseSimulation(), 'Simulation paused.')}
                className="flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
              >
                <Pause className="h-3 w-3" /> Pause
              </button>
            ) : (
              <button
                disabled={busy}
                onClick={() => handleSimAction(() => api.startSimulation(), 'Simulation running.')}
                className="flex items-center gap-1 rounded-lg bg-[#2563EB] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <Play className="h-3 w-3" /> Start
              </button>
            )}
            <button
              disabled={busy}
              onClick={() => handleSimAction(() => api.stepSimulation(1), 'Stepped 1 tick.')}
              title="Step 1 Simulation Tick"
              className="rounded-lg p-1.5 text-slate-600 hover:bg-white hover:text-blue-600 disabled:opacity-50"
            >
              <StepForward className="h-3.5 w-3.5" />
            </button>
            <button
              disabled={busy}
              onClick={() => setResetDialogOpen(true)}
              title="Reset Simulation"
              className="rounded-lg p-1.5 text-slate-600 hover:bg-white hover:text-red-600 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Alerts Bell */}
          <button
            onClick={() => setActiveTab(alertCount > 0 ? 'safety' : 'events')}
            className="relative rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            {alertCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 font-mono text-[10px] font-bold text-white">
                {alertCount}
              </span>
            )}
          </button>

          {/* Operator Profile */}
          <div className="hidden items-center gap-2 pl-1 xl:flex">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
              SO
            </div>
            <div className="leading-tight">
              <div className="text-xs font-bold text-slate-900">Safety Officer</div>
              <div className="text-[10px] text-slate-500">Operations Control</div>
            </div>
          </div>
        </div>
      </header>

      {/* Safety Veto Banner */}
      {overview?.safety_and_faults.safety_veto_active && (
        <div className="z-30 bg-red-600 px-4 py-1.5 text-center font-mono text-xs font-bold text-white shadow">
          SAFETY OFFICER GLOBAL VETO ACTIVE — ALL ROBOT MOVEMENT AND TASK ALLOCATION HALTED
        </div>
      )}

      {/* MAIN CONTENT AREA */}
      {activeTab === '3d' ? (
        <main className="relative flex-1 overflow-hidden">
          {mapData ? (
            <Warehouse3DExperience
              mapData={mapData}
              overview={overview}
              simulation={simulation}
              tasks={tasks}
              searchQuery={searchQuery}
              onRefresh={refreshAll}
              onNotify={notify}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm font-medium text-slate-600">
              Loading 3D Robotic Fulfilment World...
            </div>
          )}
        </main>
      ) : (
        <main className="flex-1 overflow-y-auto p-4 md:p-5">
          {activeTab === 'overview' && <OverviewPage overview={overview} />}
          {activeTab === 'warehouse' && (
            <LiveWarehousePage
              mapData={mapData}
              simulation={simulation}
              onRefresh={refreshAll}
              onNotify={notify}
            />
          )}
          {activeTab === 'fleet' && (
            <RobotFleetPage onRefreshGlobal={refreshAll} onNotify={notify} />
          )}
          {activeTab === 'tasks' && (
            <TaskManagerPage onRefreshGlobal={refreshAll} onNotify={notify} />
          )}
          {activeTab === 'safety' && (
            <SafetyCentrePage onRefreshGlobal={refreshAll} onNotify={notify} />
          )}
          {activeTab === 'faults' && (
            <FaultManagementPage onRefreshGlobal={refreshAll} onNotify={notify} />
          )}
          {activeTab === 'analytics' && <AnalyticsPage overview={overview} />}
          {activeTab === 'events' && <EventLogsPage onNotify={notify} />}
          {activeTab === 'settings' && (
            <SystemSettingsPage
              simulation={simulation}
              onRefreshGlobal={refreshAll}
              onNotify={notify}
            />
          )}
        </main>
      )}

      <ConfirmDialog
        open={resetDialogOpen}
        title="Confirm Simulation Reset"
        description="Resetting the simulation clears current tasks, faults, safety events, and logs, and restores the canonical 120-robot (3 active), 200-picker seed state."
        confirmLabel="Reset Simulation"
        variant="danger"
        loading={busy}
        onCancel={() => setResetDialogOpen(false)}
        onConfirm={() => {
          setResetDialogOpen(false)
          handleSimAction(() => api.resetSimulation(true), 'Simulation reset to initial seed state.')
        }}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  )
}

export default App
