'use client';

import React from 'react';
import { useFurniRoute } from '../context/FurniRouteContext';
import confetti from 'canvas-confetti';
import {
  ArrowRight,
  X,
} from 'lucide-react';

interface DemoModeOverlayProps {
  onNavigateTab: (tab: string) => void;
}

export function DemoModeOverlay({ onNavigateTab }: DemoModeOverlayProps) {
  const {
    isDemoModeRunning,
    demoStep,
    runNextDemoStep,
    stopDemoScenario,
  } = useFurniRoute();

  if (!isDemoModeRunning) return null;

  const triggerConfetti = () => {
    try {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
      });
    } catch (e) {
      // ignore
    }
  };

  const stepsMeta = [
    {
      step: 1,
      title: 'Step 1: Detect 8 Compatible Orders',
      instruction:
        'System scans order pool and flags 8 high-density orders in Navi Mumbai South afternoon corridor (100% capacity).',
      actionLabel: 'Analyze Capacity & Consolidate',
      targetTab: 'dashboard',
    },
    {
      step: 2,
      title: 'Step 2: 100% Utilization Detected',
      instruction:
        '8 orders = 100% capacity utilization. Operating cost drops to ₹400 / order (₹3,200 ÷ 8).',
      actionLabel: 'Confirm & Create Route #FR-R102',
      targetTab: 'orders',
    },
    {
      step: 3,
      title: 'Step 3: Vehicle Assignment & Dispatch',
      instruction:
        'Assign 14-ft container truck #2 (Driver Sanjay Yadav). Route dispatched for afternoon deliveries.',
      actionLabel: 'Dispatch Route to Driver App',
      targetTab: 'routes',
    },
    {
      step: 4,
      title: 'Step 4: Driver Execution & Digital POD',
      instruction:
        'Driver completes deliveries with photo proofs, digital signatures, and automated SMS confirmation.',
      actionLabel: 'Simulate All 8 Deliveries & POD',
      targetTab: 'driver',
    },
    {
      step: 5,
      title: 'Step 5: Route Completed & Analytics Updated!',
      instruction:
        'All 8 orders delivered! Dashboard and analytics recalculate savings and platform contribution margin.',
      actionLabel: 'Complete Demo & View Analytics',
      targetTab: 'analytics',
    },
  ];

  const currentStepInfo = stepsMeta.find((s) => s.step === demoStep) || stepsMeta[0];

  const handleActionClick = () => {
    if (demoStep === 4) {
      triggerConfetti();
    }
    if (demoStep === 5) {
      triggerConfetti();
      onNavigateTab('analytics');
    } else {
      onNavigateTab(currentStepInfo.targetTab);
    }
    runNextDemoStep();
  };

  return (
    <div className="fixed bottom-6 inset-x-4 max-w-3xl mx-auto z-50">
      <div className="bg-slate-900/95 text-white border-2 border-emerald-500 rounded-2xl shadow-2xl p-4 sm:p-5 backdrop-blur-xl animate-in slide-in-from-bottom duration-300">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
              <span className="text-[11px] font-black uppercase tracking-wider text-emerald-400">
                INTERACTIVE DEMO MODE SCENARIO · STEP {demoStep} OF 5
              </span>
            </div>

            <h4 className="text-base font-extrabold text-white">
              {currentStepInfo.title}
            </h4>
            <p className="text-xs text-slate-300 max-w-xl">
              {currentStepInfo.instruction}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-auto">
            <button
              onClick={handleActionClick}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/30 transition transform active:scale-95"
            >
              <span>{currentStepInfo.actionLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => stopDemoScenario()}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
              title="Exit Demo Mode"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((s) => (
              <div
                key={s}
                className={`h-1.5 rounded-full transition-all ${
                  s === demoStep
                    ? 'w-8 bg-emerald-400'
                    : s < demoStep
                    ? 'w-4 bg-emerald-600'
                    : 'w-4 bg-slate-700'
                }`}
              />
            ))}
          </div>
          <span>Scenario: 8-Order Full Capacity Milk-Run (₹400/order)</span>
        </div>
      </div>
    </div>
  );
}

