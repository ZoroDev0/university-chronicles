import React, { useEffect, useState } from 'react'
import { PlayCircle, RotateCcw, Save, Sliders } from 'lucide-react'
import { api } from '@/api/client'
import { Button, Card, CardHeader, ConfirmDialog } from '@/components/ui/primitives'
import type { HumanPicker, SimulationStatus } from '@/types/binbot'

interface Props {
  simulation: SimulationStatus | null
  onRefreshGlobal: () => Promise<void>
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void
}

const SCENARIOS = [
  { id: 1, name: 'Scenario 1: Normal Operation', desc: 'Three robots receive separate tasks and navigate routes.' },
  { id: 2, name: 'Scenario 2: Aisle Conflict (A-01)', desc: 'RB-001 reserves A-01; RB-002 requests A-01 and waits.' },
  { id: 3, name: 'Scenario 3: Human Crossing', desc: 'HP-001 crosses W-01; RB-001 engages safety interlock E-stop.' },
  { id: 4, name: 'Scenario 4: Robot Failure', desc: 'RB-003 goes offline mid-task; task interrupted & segment marked for reconciliation.' },
  { id: 5, name: 'Scenario 5: Three-Robot Commissioning', desc: 'Combined conflict + fault verification on RB-001..RB-003.' },
]

export const SystemSettingsPage: React.FC<Props> = ({
  simulation,
  onRefreshGlobal,
  onNotify,
}) => {
  const [activeLimit, setActiveLimit] = useState(simulation?.active_robot_limit ?? 3)
  const [tickMs, setTickMs] = useState(simulation?.tick_interval_ms ?? 800)
  const [pickers, setPickers] = useState<HumanPicker[]>([])
  const [confirmReset, setConfirmReset] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (simulation) {
      setActiveLimit(simulation.active_robot_limit)
      setTickMs(simulation.tick_interval_ms)
    }
    api.getPickers(12).then(setPickers).catch(() => {})
  }, [simulation?.active_robot_limit, simulation?.tick_interval_ms])

  const runAction = async (fn: () => Promise<void>) => {
    setBusy(true)
    try {
      await fn()
      await onRefreshGlobal()
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Settings update failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Simulation & Phased Fleet Scaling (1 – 120 Robots)"
            subtitle="Commissioning begins at 3 robots (RB-001..RB-003) and scales up to the 120-robot fleet"
          />
          <div className="space-y-4 p-4 text-xs">
            <div>
              <label className="flex justify-between text-slate-300">
                <span>Active Simulation Robots</span>
                <span className="font-mono font-bold text-lime-400">{activeLimit} / 120</span>
              </label>
              <input
                type="range"
                min={1}
                max={120}
                value={activeLimit}
                onChange={(e) => setActiveLimit(Number(e.target.value))}
                className="mt-2 w-full accent-lime-400"
              />
            </div>

            <div>
              <label className="flex justify-between text-slate-300">
                <span>Tick Interval (ms)</span>
                <span className="font-mono font-bold text-sky-400">{tickMs} ms</span>
              </label>
              <input
                type="range"
                min={250}
                max={2500}
                step={50}
                value={tickMs}
                onChange={(e) => setTickMs(Number(e.target.value))}
                className="mt-2 w-full accent-sky-400"
              />
            </div>

            <div className="flex gap-2">
              <Button
                variant="primary"
                disabled={busy}
                onClick={() =>
                  runAction(async () => {
                    await api.configureSimulation({
                      active_robot_limit: activeLimit,
                      tick_interval_ms: tickMs,
                    })
                    onNotify('success', `Configured active fleet=${activeLimit} robots, tick=${tickMs} ms.`)
                  })
                }
              >
                <Save className="h-3.5 w-3.5" /> Apply Configuration
              </Button>
              <Button
                variant="danger"
                disabled={busy}
                onClick={() => setConfirmReset(true)}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Database
              </Button>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Case-Study Demonstration Scenarios"
            subtitle="Deterministic reproducible scenarios for viva & commissioning verification"
          />
          <div className="divide-y divide-[#1E2430]">
            {SCENARIOS.map((sc) => (
              <div key={sc.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                <div>
                  <div className="font-semibold text-slate-100">{sc.name}</div>
                  <div className="text-slate-400">{sc.desc}</div>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={busy}
                  onClick={() =>
                    runAction(async () => {
                      const res = await api.runScenario(sc.id)
                      onNotify('info', `${res.name}: ${res.summary}`)
                    })
                  }
                >
                  <PlayCircle className="h-3.5 w-3.5" /> Load
                </Button>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Sample Pickers Management */}
      <Card>
        <CardHeader
          title="Human Workforce Roster (Showing 12 of 200 Seeded Pickers)"
          subtitle="Pickers can be positioned on walkways to test crossing zones"
          action={<Sliders className="h-4 w-4 text-slate-500" />}
        />
        <div className="grid grid-cols-2 gap-2 p-4 sm:grid-cols-3 lg:grid-cols-4 text-xs">
          {pickers.map((p) => (
            <div key={p.id} className="rounded border border-[#232936] bg-[#0B0D10] p-2.5 font-mono">
              <div className="font-bold text-slate-100">{p.id}</div>
              <div className="text-slate-400">{p.name}</div>
              <div className="mt-1 text-[11px] text-orange-300">
                {p.current_location} · {p.status}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <ConfirmDialog
        open={confirmReset}
        title="Reset Demonstration Database?"
        description="This will erase current tasks, faults, safety events, and logs, and re-seed the canonical 120-robot (3 active), 200-picker demonstration state."
        confirmLabel="Yes, Reset Database"
        variant="danger"
        loading={busy}
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false)
          runAction(async () => {
            await api.resetSimulation(true)
            onNotify('info', 'Database reset to canonical 3-robot active / 120-robot fleet seed state.')
          })
        }}
      />
    </div>
  )
}
